#!/usr/bin/env bash
# Instala sdrsharp.html en el directorio de estáticos de OpenWebRX+.
# Uso: ./install.sh [ruta_htdocs]
set -euo pipefail

SRC="$(cd "$(dirname "$0")" && pwd)/sdrsharp.html"
DST_DIR="${1:-/usr/lib/python3/dist-packages/htdocs}"

if [ ! -f "$SRC" ]; then
  echo "No se encuentra $SRC" >&2; exit 1
fi
if [ ! -d "$DST_DIR" ]; then
  echo "No existe el directorio destino: $DST_DIR" >&2
  echo "Pasa la ruta a htdocs como primer argumento." >&2
  exit 1
fi

# copia con sudo solo si hace falta
if cp "$SRC" "$DST_DIR/sdrsharp.html" 2>/dev/null; then
  echo "Instalado en $DST_DIR/sdrsharp.html"
else
  sudo cp "$SRC" "$DST_DIR/sdrsharp.html"
  echo "Instalado (con sudo) en $DST_DIR/sdrsharp.html"
fi

echo "Abre: http://<host>:8073/static/sdrsharp.html  (Ctrl+F5 para recargar sin caché)"
