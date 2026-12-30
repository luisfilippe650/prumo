#!/usr/bin/env bash
# Instala o Prumo no Ubuntu com um comando.
#
#   ./scripts/instalar.sh                  gera o pacote .deb a partir do código e instala
#   ./scripts/instalar.sh arquivo.deb      instala um .deb que você já tem
#   ./scripts/instalar.sh remover          remove o app (seus dados em ~/.local/share/financas ficam)
set -euo pipefail

raiz="$(cd "$(dirname "$0")/.." && pwd)"
cd "$raiz"

falhar() { echo "Erro: $*" >&2; exit 1; }
passo() { echo; echo "==> $*"; }

if [[ "${1:-}" == "remover" ]]; then
  passo "Removendo o Prumo (seus dados continuam em ~/.local/share/financas)"
  sudo apt-get remove -y prumo
  exit 0
fi

if [[ -n "${1:-}" ]]; then
  pacote="$(realpath "$1")"
  [[ -f "$pacote" ]] || falhar "arquivo não encontrado: $1"
else
  command -v node >/dev/null || falhar "Node.js não encontrado. Instale a versão 22.13 ou mais nova (https://nodejs.org)."
  node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||(a===22&&b>=13)?0:1)' \
    || falhar "Node.js $(node -v) é antigo demais. Use a versão 22.13 ou mais nova."
  command -v pnpm >/dev/null || falhar "pnpm não encontrado. Instale com: npm install -g pnpm"

  passo "Instalando dependências"
  pnpm install --frozen-lockfile

  passo "Gerando o pacote .deb (leva alguns minutos na primeira vez)"
  pnpm pacote
  pacote="$(ls -t release/prumo_*_amd64.deb | head -n 1)"
fi

passo "Instalando $(basename "$pacote") (vai pedir a senha de administrador)"
sudo apt-get install -y "$pacote"

echo
echo "Pronto! Abra o Prumo pelo menu de aplicativos ou rode: prumo"
echo "Para conferir a instalação num Ubuntu limpo, sem mexer no seu: ./scripts/testar-instalacao.sh"
