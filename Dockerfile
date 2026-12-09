# syntax=docker/dockerfile:1
# خدمة واحدة: مداد محفوظ في vendor/ بنفس بايتات الإصدار الرسمي، ومتحقَّق منها بالـ sha256 وقت البناء.
FROM debian:bookworm-slim

ARG MIDAD_VERSION=0.7.0
ARG MIDAD_SHA256=85fef74f068c258c387d7b381f0a395a915051462d09b8f4c993d1dc2f5ccfcc

RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl socat libsqlite3-0 xz-utils \
 && rm -rf /var/lib/apt/lists/*

COPY vendor/midad.b64.* /tmp/b64/
RUN set -eux; \
    cat /tmp/b64/midad.b64.* | base64 -d | xz -dc > /usr/local/bin/midad; \
    echo "${MIDAD_SHA256}  /usr/local/bin/midad" | sha256sum -c -; \
    chmod 0755 /usr/local/bin/midad; \
    rm -rf /tmp/b64; \
    test "$(midad --version)" = "midad ${MIDAD_VERSION}"

WORKDIR /app
COPY . /app
RUN chmod +x /app/docker-entrypoint.sh

ENV PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS "http://127.0.0.1:${PORT}/health" || exit 1

ENTRYPOINT ["/app/docker-entrypoint.sh"]
