#!/bin/sh
# مداد بيسمع على بورت ثابت محلي (ده اللي مكتوب في صلاحيات main.md)،
# والاستضافة بتدينا بورت واحد في $PORT، فبنوصّل بينهم بـ socat.
set -eu

PORT="${PORT:-8080}"

( cd /app && midad run . >> /tmp/app.log 2>&1 ) &

i=0
while [ "$i" -lt 60 ]; do
  if curl -fsS -o /dev/null "http://127.0.0.1:8788/health" 2>/dev/null; then
    break
  fi
  i=$((i + 1))
  sleep 0.5
done

if ! curl -fsS -o /dev/null "http://127.0.0.1:8788/health" 2>/dev/null; then
  echo "app did not come up" >&2
  tail -n 40 /tmp/app.log >&2 || true
  exit 1
fi

exec socat "TCP-LISTEN:${PORT},fork,reuseaddr" TCP:127.0.0.1:8788
