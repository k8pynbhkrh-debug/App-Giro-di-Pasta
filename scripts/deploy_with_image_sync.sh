#!/bin/zsh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

node scripts/build_local_qr_bundle.js
./scripts/build_recipe_web_images.sh
npm run check
npx vercel --prod --yes
