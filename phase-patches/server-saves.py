import pathlib
import sys


def edit(path, old, new, name, count=1):
    p = pathlib.Path(path)
    src = p.read_text()
    if src.count(old) != count:
        sys.exit(f"server-saves: {name} found {src.count(old)} times in {path}, expected {count} (phase changed?)")
    p.write_text(src.replace(old, new))


db = "crates/phase-server/src/persistence.rs"
edit(
    db,
    "impl GameDb {\n    pub fn is_single_user(&self) -> bool {\n",
    """const NT_B64: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

fn nt_b64(bytes: &[u8]) -> String {
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let n = (u32::from(chunk[0]) << 16)
            | (u32::from(*chunk.get(1).unwrap_or(&0)) << 8)
            | u32::from(*chunk.get(2).unwrap_or(&0));
        out.push(NT_B64[(n >> 18) as usize & 63] as char);
        out.push(NT_B64[(n >> 12) as usize & 63] as char);
        out.push(if chunk.len() > 1 { NT_B64[(n >> 6) as usize & 63] as char } else { '=' });
        out.push(if chunk.len() > 2 { NT_B64[n as usize & 63] as char } else { '=' });
    }
    out
}

fn nt_unb64(text: &str) -> Option<Vec<u8>> {
    let mut out = Vec::with_capacity(text.len() / 4 * 3);
    let mut acc = 0u32;
    let mut bits = 0u32;
    for byte in text.bytes() {
        if byte == b'=' {
            break;
        }
        let value = NT_B64.iter().position(|c| *c == byte)? as u32;
        acc = (acc << 6) | value;
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push((acc >> bits) as u8 & 0xff);
        }
    }
    Some(out)
}

impl GameDb {
    pub fn nt_export(&self, since: i64, after: &str, limit: usize) -> rusqlite::Result<serde_json::Value> {
        use std::io::Write;
        let (raw, live, high) = {
            let conn = self.conn.lock().unwrap();
            let mut raw = Vec::new();
            let mut statement = conn.prepare(
                "SELECT game_code, generation, mutation_revision, activation_epoch, retired, session_json, session_state_json, deck_pools_json, updated_at FROM game_sessions WHERE updated_at >= ?1 AND retired = 0 AND game_code > ?2 ORDER BY game_code LIMIT ?3",
            )?;
            let mut rows = statement.query(rusqlite::params![since, after, limit as i64 + 1])?;
            while let Some(row) = rows.next()? {
                let code: String = row.get(0)?;
                let updated: i64 = row.get(8)?;
                let value = serde_json::json!({
                    "game_code": code,
                    "generation": row.get::<_, i64>(1)?,
                    "mutation_revision": row.get::<_, i64>(2)?,
                    "activation_epoch": row.get::<_, Option<i64>>(3)?,
                    "retired": row.get::<_, i64>(4)?,
                    "session_json": row.get::<_, Option<String>>(5)?,
                    "session_state_json": row.get::<_, Option<String>>(6)?,
                    "deck_pools_json": row.get::<_, Option<String>>(7)?,
                    "updated_at": updated,
                });
                raw.push((code, updated, value.to_string()));
            }
            let mut live = Vec::new();
            let mut statement = conn.prepare("SELECT game_code FROM game_sessions WHERE retired = 0")?;
            let mut rows = statement.query([])?;
            while let Some(row) = rows.next()? {
                live.push(row.get::<_, String>(0)?);
            }
            let mut high = Vec::new();
            let mut statement = conn.prepare("SELECT game_code, generation FROM full_generation_high_water")?;
            let mut rows = statement.query([])?;
            while let Some(row) = rows.next()? {
                high.push(serde_json::json!([row.get::<_, String>(0)?, row.get::<_, i64>(1)?]));
            }
            (raw, live, high)
        };
        let mut raw = raw;
        let more = raw.len() > limit;
        raw.truncate(limit);
        let next = if more { raw.last().map(|row| row.0.clone()) } else { None };
        let rows: Vec<serde_json::Value> = raw
            .into_iter()
            .map(|(code, updated, text)| {
                let mut encoder = flate2::write::GzEncoder::new(Vec::new(), flate2::Compression::fast());
                let _ = encoder.write_all(text.as_bytes());
                let packed = encoder.finish().unwrap_or_default();
                serde_json::json!({"code": code, "updated_at": updated, "gz": nt_b64(&packed)})
            })
            .collect();
        Ok(serde_json::json!({"now": now_epoch(), "rows": rows, "live": live, "high": high, "next": next}))
    }

    pub fn nt_import(&self, value: &serde_json::Value) -> rusqlite::Result<usize> {
        use std::io::Read;
        let mut decoded = Vec::new();
        for item in value["rows"].as_array().into_iter().flatten() {
            let Some(packed) = item["gz"].as_str().and_then(nt_unb64) else {
                continue;
            };
            let mut text = String::new();
            if flate2::read::GzDecoder::new(&packed[..]).read_to_string(&mut text).is_err() {
                continue;
            }
            if let Ok(row) = serde_json::from_str::<serde_json::Value>(&text) {
                if row["game_code"].as_str().is_some() {
                    decoded.push(row);
                }
            }
        }
        let mut conn = self.conn.lock().unwrap();
        let tx = conn.transaction()?;
        let mut count = 0;
        for row in &decoded {
            tx.execute(
                "INSERT OR REPLACE INTO game_sessions (game_code, generation, mutation_revision, activation_epoch, retired, session_json, session_state_json, deck_pools_json, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
                rusqlite::params![
                    row["game_code"].as_str(),
                    row["generation"].as_i64().unwrap_or(0),
                    row["mutation_revision"].as_i64().unwrap_or(0),
                    row["activation_epoch"].as_i64(),
                    row["retired"].as_i64().unwrap_or(0),
                    row["session_json"].as_str(),
                    row["session_state_json"].as_str(),
                    row["deck_pools_json"].as_str(),
                    row["updated_at"].as_i64().unwrap_or(0),
                ],
            )?;
            count += 1;
        }
        for item in value["high"].as_array().into_iter().flatten() {
            if let (Some(code), Some(generation)) = (item[0].as_str(), item[1].as_i64()) {
                tx.execute(
                    "INSERT INTO full_generation_high_water (game_code, generation) VALUES (?1, ?2) ON CONFLICT(game_code) DO UPDATE SET generation = MAX(generation, excluded.generation)",
                    rusqlite::params![code, generation],
                )?;
            }
        }
        tx.commit()?;
        Ok(count)
    }

    pub fn is_single_user(&self) -> bool {
""",
    "impl GameDb",
)

main = "crates/phase-server/src/main.rs"
edit(
    main,
    "    // Restore persisted game sessions from disk. In lobby-only mode the\n",
    """    if let Some(wait) = std::env::var("NT_RESTORE_WAIT_SECS")
        .ok()
        .and_then(|value| value.parse::<u64>().ok())
        .filter(|value| *value > 0)
    {
        nt_wait_for_restore(game_db.clone(), cli.bind, cli.port, wait).await;
    }

    // Restore persisted game sessions from disk. In lobby-only mode the
""",
    "restore anchor",
)
edit(
    main,
    "    let mut http_router: Router<AppState> = Router::new()\n        .route(\"/health\", get(health))\n",
    "    let mut http_router: Router<AppState> = Router::new()\n        .route(\"/health\", get(health))\n        .route(\"/__nt_saves\", get(nt_saves))\n        .route(\"/__nt_flush\", post(nt_flush))\n",
    "router health",
)
edit(
    main,
    "async fn health() -> &'static str {\n",
    """fn nt_key_ok(headers: &axum::http::HeaderMap) -> bool {
    match std::env::var("NT_SAVE_KEY") {
        Ok(key) if !key.is_empty() => {
            headers.get("x-nt-key").and_then(|value| value.to_str().ok()) == Some(key.as_str())
        }
        _ => true,
    }
}

async fn nt_saves(
    axum::extract::State(app): axum::extract::State<AppState>,
    headers: axum::http::HeaderMap,
    axum::extract::Query(query): axum::extract::Query<HashMap<String, String>>,
) -> axum::response::Response {
    use axum::response::IntoResponse as _;
    if !nt_key_ok(&headers) {
        return (axum::http::StatusCode::FORBIDDEN, "no").into_response();
    }
    let since = query.get("since").and_then(|value| value.parse::<i64>().ok()).unwrap_or(0);
    let after = query.get("after").cloned().unwrap_or_default();
    let limit = query.get("limit").and_then(|value| value.parse::<usize>().ok()).unwrap_or(8).clamp(1, 64);
    let db = app.game_db.clone();
    match tokio::task::spawn_blocking(move || db.nt_export(since, &after, limit)).await {
        Ok(Ok(value)) => axum::Json(value).into_response(),
        Ok(Err(error)) => {
            warn!(%error, "save export failed");
            (axum::http::StatusCode::INTERNAL_SERVER_ERROR, "export failed").into_response()
        }
        Err(_) => (axum::http::StatusCode::INTERNAL_SERVER_ERROR, "export failed").into_response(),
    }
}

async fn nt_flush(
    axum::extract::State(app): axum::extract::State<AppState>,
    headers: axum::http::HeaderMap,
) -> axum::response::Response {
    use axum::response::IntoResponse as _;
    if !nt_key_ok(&headers) {
        return (axum::http::StatusCode::FORBIDDEN, "no").into_response();
    }
    let saved = flush_sessions_on_shutdown(
        &app.context.game_executor,
        &app.sessions,
        &app.draft_sessions,
        &app.game_db,
    )
    .await;
    info!(count = saved.len(), "flushed every game for a handover");
    saved.len().to_string().into_response()
}

async fn nt_wait_for_restore(game_db: SharedGameDb, bind: IpAddr, port: u16, wait: u64) {
    use axum::response::IntoResponse as _;
    let listener = match tokio::net::TcpListener::bind((bind, port)).await {
        Ok(listener) => listener,
        Err(error) => {
            warn!(%error, "restore listener could not bind; starting without restored saves");
            return;
        }
    };
    let (done_tx, done_rx) = tokio::sync::oneshot::channel::<()>();
    let done = Arc::new(std::sync::Mutex::new(Some(done_tx)));
    let router = Router::new()
        .route(
            "/health",
            get(|| async { (axum::http::StatusCode::SERVICE_UNAVAILABLE, "waiting for saves") }),
        )
        .route(
            "/__nt_restore",
            post(move |headers: axum::http::HeaderMap, body: axum::body::Bytes| {
                let db = game_db.clone();
                let done = done.clone();
                async move {
                    if !nt_key_ok(&headers) {
                        return (axum::http::StatusCode::FORBIDDEN, "no".to_string()).into_response();
                    }
                    let result = tokio::task::spawn_blocking(move || {
                        serde_json::from_slice::<serde_json::Value>(&body)
                            .map_err(|error| error.to_string())
                            .and_then(|value| {
                                db.nt_import(&value)
                                    .map(|count| (count, value["done"].as_bool().unwrap_or(true)))
                                    .map_err(|error| error.to_string())
                            })
                    })
                    .await
                    .unwrap_or_else(|error| Err(error.to_string()));
                    if !matches!(result, Ok((_, false))) {
                        if let Some(tx) = done.lock().unwrap().take() {
                            let _ = tx.send(());
                        }
                    }
                    let result = result.map(|(count, _)| count);
                    match result {
                        Ok(count) => {
                            info!(count, "loaded saved games from outside the container");
                            (axum::http::StatusCode::OK, count.to_string()).into_response()
                        }
                        Err(error) => {
                            warn!(%error, "saved games could not be loaded");
                            (axum::http::StatusCode::BAD_REQUEST, error).into_response()
                        }
                    }
                }
            }),
        )
        .layer(axum::extract::DefaultBodyLimit::max(64 * 1024 * 1024));
    info!(seconds = wait, "waiting for saved games before starting");
    let shutdown = async move {
        let _ = tokio::time::timeout(std::time::Duration::from_secs(wait), done_rx).await;
    };
    if let Err(error) = axum::serve(listener, router).with_graceful_shutdown(shutdown).await {
        warn!(%error, "restore listener stopped");
    }
}

async fn health() -> &'static str {
""",
    "health fn",
)
print("server-saves: applied")
