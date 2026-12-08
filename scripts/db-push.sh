#!/usr/bin/env bash
# Push the DB schema to ANY remote Postgres (Neon/Supabase/Vercel Storage).
# Usage: bash scripts/db-push.sh "postgresql://user:pass@host/db?sslmode=require"
set -euo pipefail
cd "$(dirname "$0")/.."
DB="${1:?DATABASE_URL required}"
cat > drizzle.config.remote.json <<EOF
{
  "dialect": "postgresql",
  "schema": "./src/db/schema.ts",
  "dbCredentials": { "url": "$DB" }
}
EOF
npx --yes drizzle-kit push --config=drizzle.config.remote.json --force
rm -f drizzle.config.remote.json
echo ">> schema pushed to remote database"
