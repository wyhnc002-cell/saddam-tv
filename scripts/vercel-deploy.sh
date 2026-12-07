#!/usr/bin/env bash
# SADDAM TV — full one-command production deploy.
# Usage: bash scripts/vercel-deploy.sh <VERCEL_TOKEN> <DATABASE_URL> [project-name] [admin-password]
# Does: create/link Vercel project -> set DATABASE_URL -> deploy -> push DB schema ->
#       set the public base URL inside the admin (so QR codes carry the real domain).
set -euo pipefail
cd "$(dirname "$0")/.."

TOKEN="${1:?VERCEL_TOKEN required}"
DB_URL="${2:?DATABASE_URL required}"
NAME="${3:-saddam-tv}"
ADMIN_PASS="${4:-SADDAM-ADMIN}"

echo ">> linking Vercel project: $NAME"
npx --yes vercel link --yes --project "$NAME" --token "$TOKEN" > /dev/null

echo ">> setting DATABASE_URL (production)"
npx --yes vercel env rm DATABASE_URL production --yes --token "$TOKEN" > /dev/null 2>&1 || true
printf '%s' "$DB_URL" | npx --yes vercel env add DATABASE_URL production --token "$TOKEN" > /dev/null

echo ">> deploying to production..."
URL="$(npx --yes vercel deploy --prod --yes --token "$TOKEN" | tail -1)"
echo ">> live at: $URL"

echo ">> pushing database schema"
DATABASE_URL="$DB_URL" npx --yes drizzle-kit push --force > /dev/null

echo ">> configuring public base URL in admin"
JAR=/tmp/saddam-admin.jar
curl -s -c "$JAR" -X POST "$URL/api/admin/login" -H 'content-type: application/json' \
  -d "{\"password\":\"$ADMIN_PASS\"}" > /dev/null
curl -s -b "$JAR" -X POST "$URL/api/admin/settings" -H 'content-type: application/json' \
  -d "{\"baseUrl\":\"$URL\"}" > /dev/null
rm -f "$JAR"

echo
echo "================ SADDAM TV IS LIVE ================"
echo "  site      : $URL/"
echo "  admin     : $URL/admin"
echo "  operator  : $URL/operator/player_api.php?username=saddam&password=saddam2026"
echo "  install   : open $URL/ on phone/TV -> browser menu -> Install app"
echo "  QR codes  : $URL/admin -> activation/subscriber QR buttons"
echo "==================================================="
