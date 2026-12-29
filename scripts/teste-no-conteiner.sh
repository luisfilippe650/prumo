#!/usr/bin/env bash
# Roda DENTRO do contêiner (chamado por testar-instalacao.sh).
set -uo pipefail
export DEBIAN_FRONTEND=noninteractive HOME=/root
falhas=0
confere() { # confere "descrição" comando...
  local descricao="$1"; shift
  if "$@" >/dev/null 2>&1; then echo "  ok   $descricao"; else echo "  FALHOU  $descricao"; falhas=$((falhas + 1)); fi
}

echo "[1/6] Preparando um Ubuntu limpo"
apt-get update -qq >/dev/null && apt-get install -y -qq xvfb curl >/dev/null 2>&1 || { echo "Não consegui preparar o contêiner"; exit 1; }

echo "[2/6] Instalando o pacote (as dependências vêm sozinhas)"
cp /pacote/prumo.deb /tmp/prumo.deb
apt-get install -y -qq /tmp/prumo.deb >/tmp/apt.log 2>&1 || { cat /tmp/apt.log; echo "  FALHOU  apt install"; exit 1; }
confere "executável em /opt/Prumo/prumo" test -x /opt/Prumo/prumo
confere "comando prumo no PATH" test -e /usr/bin/prumo
confere "entrada no menu de aplicativos" test -f /usr/share/applications/prumo.desktop
confere "ícone instalado" test -f /usr/share/icons/hicolor/512x512/apps/prumo.png
confere "extensão do GNOME no pacote" test -f /opt/Prumo/resources/gnome-extension/extension.js
confere "servidor MCP no pacote" test -f /opt/Prumo/resources/mcp/main.js

echo "[3/6] Abrindo o app (sem tela, por Xvfb)"
xvfb-run -a /opt/Prumo/prumo --no-sandbox --remote-debugging-port=9333 >/tmp/app.log 2>&1 &
# espera a página carregar (o título só existe depois disso)
for _ in $(seq 1 40); do curl -sf localhost:9333/json >/tmp/alvos.json && grep -q '"title": "Prumo"' /tmp/alvos.json && break; sleep 1; done
confere "janela abriu com o título Prumo" grep -q '"title": "Prumo"' /tmp/alvos.json
confere "banco criado em ~/.local/share/financas" test -f /root/.local/share/financas/financas.db
confere "página carregada pela API local" grep -q '"url": "http://127.0.0.1:' /tmp/alvos.json
pkill -f /opt/Prumo/prumo; sleep 2

echo "[4/6] Manutenção (painel e backup) com o executável do app como Node"
ELECTRON_RUN_AS_NODE=1 /opt/Prumo/prumo /opt/Prumo/resources/manutencao/main.cjs >/tmp/manut.log 2>&1
confere "painel.json gerado" test -f /root/.local/share/financas/painel.json
confere "backup criado" bash -c 'ls /root/.local/share/financas/backups/financas-*.db'
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"t","version":"1"}}}' > /tmp/mcp-in
confere "servidor MCP responde" bash -c 'ELECTRON_RUN_AS_NODE=1 timeout 8 /opt/Prumo/prumo /opt/Prumo/resources/mcp/main.js < /tmp/mcp-in 2>/dev/null | grep -q "\"serverInfo\""'

echo "[5/6] Atualizando (instalar de novo por cima): os dados precisam continuar"
confere "banco existe antes de atualizar" test -f /root/.local/share/financas/financas.db
antes="$(md5sum /root/.local/share/financas/financas.db | cut -d' ' -f1)"
apt-get install -y -qq --reinstall /tmp/prumo.deb >/tmp/apt2.log 2>&1
depois="$(md5sum /root/.local/share/financas/financas.db | cut -d' ' -f1)"
confere "banco intacto depois de reinstalar" test -n "$antes" -a "$antes" = "$depois"
confere "app continua instalado" test -x /opt/Prumo/prumo

echo "[6/6] Removendo"
apt-get remove -y -qq prumo >/tmp/apt3.log 2>&1
confere "pasta do app removida" test ! -e /opt/Prumo
confere "comando prumo removido" test ! -e /usr/bin/prumo
confere "dados do usuário preservados" test -f /root/.local/share/financas/financas.db

echo
if [[ $falhas -eq 0 ]]; then echo "TUDO CERTO: instalar, abrir, atualizar e remover funcionam num Ubuntu limpo."; else echo "$falhas verificação(ões) falharam. Logs: /tmp/*.log dentro do contêiner."; tail -n 15 /tmp/app.log; fi
exit $falhas
