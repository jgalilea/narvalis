#!/usr/bin/env bash
# Sincroniza las notas y las sube a GitHub (GitHub Pages recompila la web).
set -euo pipefail
cd "$(dirname "$0")"

./sincronizar.sh

# Avisos (no bloquean): tipo, description, campos, valores y enlaces.
node comprobar.mjs || true

# No publicar rutas locales: los plugins locales (plugins/*) quedan con una ruta
# genérica en quartz.lock.json; el workflow de GitHub la sustituye por la real.
sed -i -E 's#"resolved": "[^"]*/plugins/([^"]+)"#"resolved": "/repo/plugins/\1"#' quartz.lock.json

npx quartz sync
