#!/bin/zsh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

echo "1/4 Baue lokalen QR-Bundle neu ..."
node scripts/build_local_qr_bundle.js

echo "2/4 Synchronisiere optimierte Rezeptbilder ..."
./scripts/build_recipe_web_images.sh

echo "3/4 Prüfe Tests und Produktions-Build ..."
npm run check

echo "4/4 Deploye auf Vercel ..."
npx vercel --prod --yes
