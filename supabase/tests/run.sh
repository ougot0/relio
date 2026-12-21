#!/usr/bin/env bash
# Lance un Postgres 16 jetable, applique la migration et exécute les tests RLS.
set -euo pipefail
cd "$(dirname "$0")"
BIN=$(ls -d /usr/lib/postgresql/*/bin | tail -1)
TMP=$(mktemp -d); PORT=${PGTEST_PORT:-54329}
chown postgres "$TMP" 2>/dev/null || true
AS="" ; [ "$(id -u)" = 0 ] && AS="runuser -u postgres --"
$AS "$BIN/initdb" -D "$TMP/db" -A trust -U postgres >/dev/null
$AS "$BIN/pg_ctl" -D "$TMP/db" -o "-p $PORT -k $TMP" -o "-c wal_level=logical" -l "$TMP/log" -w start >/dev/null
trap '$AS "$BIN/pg_ctl" -D "$TMP/db" -m immediate stop >/dev/null; rm -rf "$TMP"' EXIT
P="psql -h $TMP -p $PORT -U postgres -d postgres -v ON_ERROR_STOP=1 -q"
$P -f stub_supabase.sql
for f in ../migrations/*.sql; do $P -f "$f"; done
$P -o /dev/null -f rls_test.sql
echo "✅ Tests base de données réussis"
