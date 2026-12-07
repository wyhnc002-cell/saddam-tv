#!/usr/bin/env bash
# SADDAM TV — push the whole project to YOUR GitHub account.
# The token is read from: arg 1 | $GITHUB_TOKEN | the admin console (saved in DB).
# Usage:  bash scripts/push-github.sh [token] [repo-name]
set -euo pipefail
cd "$(dirname "$0")/.."

DB_URL="${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:5432/app_db}"
TOKEN="${1:-${GITHUB_TOKEN:-}}"
REPO_NAME="${2:-saddam-tv}"

if [ -z "$TOKEN" ]; then
  TOKEN="$(psql "$DB_URL" -tAc "select value from settings where key='github_token' limit 1" 2>/dev/null | tr -d '[:space:]' || true)"
fi
if [ -z "$TOKEN" ]; then
  echo "ERROR: no GitHub token found." >&2
  echo "Save it first: open /admin -> tab «ربط GitHub» -> verify (it gets stored server-side)." >&2
  exit 1
fi

ME="$(curl -sf -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" https://api.github.com/user)"
LOGIN="$(printf '%s' "$ME" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>console.log(JSON.parse(d).login))")"
echo ">> GitHub user: $LOGIN"

EXISTS="$(curl -s -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $TOKEN" "https://api.github.com/repos/$LOGIN/$REPO_NAME")"
if [ "$EXISTS" != "200" ]; then
  curl -sf -X POST \
    -H "Authorization: Bearer $TOKEN" \
    -H "Accept: application/vnd.github+json" \
    -H "Content-Type: application/json" \
    -d "{\"name\":\"$REPO_NAME\",\"private\":false,\"auto_init\":true,\"description\":\"SADDAM TV — IPTV web app (Next.js + PostgreSQL)\"}" \
    https://api.github.com/user/repos > /dev/null
  echo ">> Created repository $LOGIN/$REPO_NAME"
else
  echo ">> Repository $LOGIN/$REPO_NAME already exists"
fi

if [ ! -d .git ]; then git init -b main > /dev/null; fi
git config user.email >/dev/null 2>&1 || git config user.email "saddam-tv@users.noreply.github.com"
git config user.name >/dev/null 2>&1 || git config user.name "SADDAM TV"
git add -A
git commit -m "SADDAM TV v1.0.0 — full app" > /dev/null 2>&1 || echo ">> nothing new to commit"
git remote remove origin 2>/dev/null || true
git remote add origin "https://x-access-token:$TOKEN@github.com/$LOGIN/$REPO_NAME.git"
git push -u origin main --force > /dev/null 2>&1
echo
echo ">> DONE: https://github.com/$LOGIN/$REPO_NAME"
echo ">> Next: vercel.com -> New Project -> import the repo -> add env DATABASE_URL -> deploy."
echo ">> Then in /admin set «الرابط العام للتطبيق» to your Vercel domain so QR codes open it."
