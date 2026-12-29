#!/usr/bin/env bash
# Testa o pacote .deb num Ubuntu limpo, dentro de um contêiner Docker descartável.
# Seu computador não é alterado. Confere: instalar, abrir, manutenção, atualizar e remover.
#
#   ./scripts/testar-instalacao.sh                 usa o .deb mais novo de release/
#   ./scripts/testar-instalacao.sh arquivo.deb     usa o arquivo informado
#   IMAGEM=ubuntu:22.04 ./scripts/testar-instalacao.sh   testa em outra versão do Ubuntu
set -euo pipefail

raiz="$(cd "$(dirname "$0")/.." && pwd)"
command -v docker >/dev/null || { echo "Erro: o Docker é necessário para este teste." >&2; exit 1; }

pacote="${1:-$(ls -t "$raiz"/release/prumo_*_amd64.deb 2>/dev/null | head -n 1)}"
[[ -f "$pacote" ]] || { echo "Erro: nenhum .deb encontrado. Rode ./scripts/instalar.sh ou pnpm pacote antes." >&2; exit 1; }
imagem="${IMAGEM:-ubuntu:24.04}"

echo "Testando $(basename "$pacote") em $imagem"
docker run --rm -i \
  -v "$(realpath "$pacote")":/pacote/prumo.deb:ro \
  -v "$raiz/scripts/teste-no-conteiner.sh":/teste.sh:ro \
  "$imagem" bash /teste.sh
