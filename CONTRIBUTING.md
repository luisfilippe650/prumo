# Como contribuir

Obrigado pelo interesse no Prumo! O projeto é pequeno de propósito, e a ideia é mantê-lo assim: simples, legível e fácil de mudar.

## Preparando o ambiente

Você precisa de [Node.js](https://nodejs.org) 22.13 ou mais novo e do pnpm (`npm install -g pnpm`).

```bash
git clone https://github.com/luisfilippe650/app_financias.git
cd app_financias
pnpm install
pnpm -r typecheck
pnpm -r test
```

## Rodando em desenvolvimento

```bash
pnpm --filter @financas/core seed            # cria data/dev.db com dados fictícios
pnpm --filter @financas/api dev              # API em http://127.0.0.1:3333 (token "dev")
pnpm --filter @financas/web dev --port 5173  # tela em http://localhost:5173
```

Para abrir o app Electron de verdade:

```bash
pnpm --filter @financas/web build && pnpm --filter @financas/mcp build
pnpm --filter financas dev
```

Para gerar e testar o pacote:

```bash
pnpm pacote                        # gera release/prumo_<versão>_amd64.deb
./scripts/testar-instalacao.sh     # testa num Ubuntu limpo (precisa do Docker)
```

## Publicar uma versão

1. Suba a versão em `apps/desktop/package.json` (por exemplo `0.2.0`) e faça o commit.
2. Crie e envie a tag com o mesmo número: `git tag v0.2.0 && git push origin v0.2.0`.
3. O workflow [release.yml](.github/workflows/release.yml) confere que a tag bate com a versão, roda os testes, gera o `.deb` e publica o release com o `.deb` e o `SHA256SUMS`.

Os apps instalados passam a avisar da versão nova em **Sobre, Atualizações**. O botão "Baixar e instalar" só aparece se o release tiver o `.deb` e o `SHA256SUMS`.

## Como o código é organizado

Leia [docs/ARQUITETURA.md](docs/ARQUITETURA.md) primeiro. Em resumo: as regras ficam em `packages/core`; a API, o MCP e a tela só as chamam.

## Princípios

- **Simples e legível.** Prefira o código óbvio ao esperto. Funções pequenas, nomes que explicam, sem abstração antes da necessidade.
- **Regra de negócio só no `core`**, com teste. Nada de cálculo dentro de controller ou componente.
- **Dinheiro em centavos inteiros**, meses como `"AAAA-MM"`.
- **Nunca edite uma migration já lançada.** Crie uma nova no fim de `packages/core/src/migrations/index.ts`.
- **Só dados fictícios** em seed, testes, capturas de tela e issues. Nunca dados reais de ninguém.
- **Visual:** siga os componentes e o CSS existentes (estilo limpo, inspirado no macOS). Se precisar de um componente novo, use o mesmo padrão.
- **Segurança em primeiro lugar:** a API só escuta em `127.0.0.1`, as ferramentas do MCP que gravam exigem confirmação, e o app não faz chamadas externas.

## Enviando uma mudança

1. Abra uma issue descrevendo o problema ou a ideia (para mudanças grandes, antes de programar).
2. Crie uma branch a partir da `develop`.
3. Escreva ou ajuste testes junto com a mudança.
4. Confira que `pnpm -r typecheck` e `pnpm -r test` passam.
5. Faça commits curtos no estilo `tipo: o que mudou` (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`), em português.
6. Abra o pull request contra a `develop`, explicando o que mudou e por quê.

## Reportando problemas

Descreva o que você fez, o que esperava e o que aconteceu, com a versão do app (aba Sobre) e do Ubuntu. Se for um problema de segurança, leia o [SECURITY.md](SECURITY.md) antes.
