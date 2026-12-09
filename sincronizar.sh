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
  --exclude='Plantillas' \
  --exclude='CLAUDE.md' \
  --exclude='_*' \
  --exclude='.obsidian' \
  --exclude='.trash' \
  -cf - . | tar -C "$DESTINO" -xf -

# «revisar:» son notas privadas del autor: no se publican (ni siquiera en el repositorio).
find "$DESTINO" -name '*.md' -print0 | xargs -0 -r python3 -I -c '
import sys, re
for p in sys.argv[1:]:
    t = open(p, encoding="utf-8").read()
    m = re.match(r"^---\n(.*?)\n---\n", t, re.S)
    if not m:
        continue
    fm = "\n".join(l for l in m.group(1).split("\n") if not l.startswith("revisar:"))
    n = "---\n" + fm + "\n---\n" + t[m.end():]
    if n != t:
        open(p, "w", encoding="utf-8").write(n)
'

echo "Sincronizadas $(find "$DESTINO" -name '*.md' | wc -l) notas en $DESTINO"
