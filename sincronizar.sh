#!/usr/bin/env bash
# Copia las notas de Narvalis a content/ dejando fuera lo privado.
# Solo lee de la bóveda; nunca la modifica.
set -euo pipefail

ORIGEN="$HOME/Documentos/cerebro/10_Proyectos/11_Narvalis"
DESTINO="$(cd "$(dirname "$0")" && pwd)/content"

if [ ! -f "$ORIGEN/index.md" ]; then
  echo "No encuentro $ORIGEN/index.md; ¿se ha movido la carpeta?" >&2
  exit 1
fi

mkdir -p "$DESTINO"
find "$DESTINO" -mindepth 1 -delete

tar -C "$ORIGEN" \
  --exclude='00_private' \
  --exclude='CLAUDE.md' \
  --exclude='_*' \
  --exclude='.obsidian' \
  --exclude='.trash' \
  -cf - . | tar -C "$DESTINO" -xf -

echo "Sincronizadas $(find "$DESTINO" -name '*.md' | wc -l) notas en $DESTINO"
