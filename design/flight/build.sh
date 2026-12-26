#!/usr/bin/env bash
# Builds one model and puts it on the site: bash build.sh london [samples]
# Models with several parts take the part as well: bash build.sh robot:head
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out
file="${1/:/-}"
python3 bake.py "$1" "${2:-128}"
python3 encode.py "$file"
node pack.mjs "$file" "../../public/flight/v1/$file.bin"
