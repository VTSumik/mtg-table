FROM ubuntu:24.04
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
COPY build/phase-server /usr/local/bin/phase-server
COPY build/card-data.json /var/lib/phase-server/card-data.json
ENV PORT=9374 PHASE_DATA_DIR=/var/lib/phase-server RUST_LOG=info
EXPOSE 9374
CMD ["phase-server", "--no-data-download"]
