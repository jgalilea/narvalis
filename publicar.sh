#!/usr/bin/env bash
# Sincroniza las notas y las sube a GitHub (GitHub Pages recompila la web).
set -euo pipefail
cd "$(dirname "$0")"

./sincronizar.sh
npx quartz sync
