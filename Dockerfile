# syntax=docker/dockerfile:1
# خدمة واحدة: مداد بينزّل من الريبو الرسمي بنسخة مثبّتة ومتحقَّق منها بالـ sha256.
FROM debian:bookworm-slim

ARG MIDAD_VERSION=0.5.1
ARG MIDAD_SHA256=3601cb8b4dfb20e20bdaf6f312b5563a00457371fa8997e1fe29b8b4721caf73

RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl socat libsqlite3-0 \
 && rm -rf /var/lib/apt/lists/*

RUN set -eux; \
    curl -fsSL -o /tmp/midad.tgz "https://github.com/midadlang/midad/releases/download/v${MIDAD_VERSION}/midad-x86_64-unknown-linux-gnu.tar.gz"; \
    echo "${MIDAD_SHA256}  /tmp/midad.tgz" | sha256sum -c -; \
    tar -xzf /tmp/midad.tgz -C /usr/local/bin midad; \
    chmod 0755 /usr/local/bin/midad; \
    rm -f /tmp/midad.tgz; \
    midad --version

WORKDIR /app
COPY . /app
RUN chmod +x /app/docker-entrypoint.sh

ENV PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS "http://127.0.0.1:${PORT}/health" || exit 1

ENTRYPOINT ["/app/docker-entrypoint.sh"]
