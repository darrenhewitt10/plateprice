#!/usr/bin/env bash
# Pushes PlatePrice to GitHub (repo: plateprice) and deploys it to the
# existing Netlify project "plateprice-app". Safe to re-run.
set -euo pipefail

REPO_NAME="plateprice"
NETLIFY_SITE_ID="bdb61b4d-3c77-4692-9ab4-2c05a026ffb2"   # plateprice-app
cd "$(dirname "$0")"

need() { command -v "$1" >/dev/null 2>&1 || { echo "Missing: $1. $2"; exit 1; }; }
need git  "Install Git: https://git-scm.com/downloads"
need gh   "Install GitHub CLI: https://cli.github.com (Mac: brew install gh)"
need npx  "Install Node.js LTS: https://nodejs.org"

echo "== 1/4 GitHub login"
gh auth status >/dev/null 2>&1 || gh auth login --web --git-protocol https
GH_USER="$(gh api user --jq .login)"
echo "Signed in as $GH_USER"

echo "== 2/4 Commit"
[ -d .git ] || git init -b main
git add -A
git diff --cached --quiet || git commit -m "PlatePrice: menu costing for independent restaurants"

echo "== 3/4 Push to github.com/$GH_USER/$REPO_NAME"
if gh repo view "$GH_USER/$REPO_NAME" >/dev/null 2>&1; then
  git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$GH_USER/$REPO_NAME.git"
  git push -u origin main
else
  gh repo create "$REPO_NAME" --public --source=. --remote=origin --push \
    --description "Menu costing for independent restaurants: know what every plate really costs."
fi

echo "== 4/4 Deploy to Netlify (plateprice-app)"
NETLIFY="npx -y netlify-cli"
$NETLIFY status >/dev/null 2>&1 || $NETLIFY login
$NETLIFY link --id "$NETLIFY_SITE_ID"
$NETLIFY deploy --prod --dir site --message "Deploy from $(git rev-parse --short HEAD)"

echo
echo "Done."
echo "GitHub:  https://github.com/$GH_USER/$REPO_NAME"
echo "Live:    https://plateprice-app.netlify.app"
echo "Last step (by hand): Netlify > plateprice-app > Project configuration > Access & security >"
echo "Visitor access: turn off Team login so the link opens without signing in."
