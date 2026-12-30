# Arquitetura

O Prumo é um app de desktop feito de peças pequenas e separadas. A regra de ouro: **as regras de negócio vivem em um só lugar** (`packages/core`) e tudo o mais (tela, API, Claude) só chama essas regras.

```
 Claude Desktop ──stdio──▶ apps/mcp ─┐
                                      ├──▶ FinancasService ──▶ Repositories ──▶ SQLite
 apps/web (React) ──HTTP──▶ apps/api ─┘     (packages/core)
        ▲                      ▲
        └──── apps/desktop (Electron) abre a janela, inicia a API e serve a tela
```

## Camadas

| Pasta | Responsabilidade | Depende de |
|---|---|---|
| `packages/core` | Domínio, regras de cálculo, services, repositórios (SQLite e em memória), validação (Zod), migrations | só `zod` e `node:sqlite` |
| `apps/api` | Rotas e controllers do Fastify; autenticação por token; erros padronizados | `core` |
| `apps/mcp` | Ferramentas MCP (stdio) para o Claude, com confirmação nas que gravam | `core` |
| `apps/web` | Tela em React + Vite; fala com a API | tipos do `core` |
| `apps/desktop` | Janela Electron, ciclo de vida, integração com o Ubuntu, pacote `.deb` | `api`, `core` |
| `apps/gnome-extension` | Indicador do painel do GNOME, só leitura | nada (lê um JSON) |

`core` **não importa Fastify nem MCP**. Por isso os cálculos são testados sem subir servidor, e a API e o MCP são só "controllers" finos sobre o mesmo `FinancasService`.

## Decisões que valem saber

**Dinheiro em centavos inteiros.** Nunca `float`. Divisões usam piso e o centavo que sobra fica com o usuário (`dividirParcela`).

**Meses como texto `"AAAA-MM"`.** Comparam-se como texto e a parcela `n` de uma compra cai em `primeiroMes + (n - 1)`. A data de hoje vem do fuso local, não de UTC.

**SQLite pelo `node:sqlite`.** Sem módulo nativo para compilar: funciona no Node e no Electron. Opções de abertura: modo WAL, `busy_timeout` de 5 s e chaves estrangeiras ligadas, para o app e o MCP gravarem no mesmo arquivo sem travar.

**Migrations por `PRAGMA user_version`.** Cada migration é um arquivo em `packages/core/src/migrations/` e roda uma vez, numa transação. **Nunca edite uma migration já lançada**: crie outra no fim da lista.

**Repositórios por interface.** `Repositorios` tem duas implementações: SQLite (produção) e memória (testes dos services). O repositório SQLite genérico só grava colunas de uma lista fixa, então nada vindo de fora vira SQL.

**API local e segura.**
- Escuta só em `127.0.0.1`, numa porta livre sorteada a cada abertura.
- Todas as rotas de dados exigem `Authorization: Bearer <token>`, com um token aleatório por sessão (comparação em tempo constante). A tela estática é pública; os dados não.
- O Electron entrega o token à tela pelo `preload` (`window.financasApp.token`). A tela e a API têm a mesma origem, então não há CORS.
- Erros seguem um formato único: `{ "erro": { "codigo", "mensagem", "detalhes?" } }`.

**Janela Electron restrita.** `contextIsolation` ligado, `nodeIntegration` desligado, `sandbox` ligado, política de conteúdo `default-src 'self'`, nenhum site externo carregado. Só links da tela "Sobre" abrem no navegador do sistema, e só para endereços permitidos. Os comandos do Ubuntu (timer, extensão) são IPC aceito somente da nossa própria janela.

**MCP com confirmação.** As ferramentas que gravam recebem `confirmado` (padrão `false`) e, sem ele, devolvem uma prévia ("nada foi gravado ainda"). O Claude não tem ferramenta de apagar. A preferência `claude.gravar_sem_confirmar` (desligada por padrão, ligada na aba Claude) dispensa a confirmação; o MCP a lê do banco a cada chamada. O MCP escreve logs só no `stderr`, porque o `stdout` é o protocolo.

**Preferências no banco.** Colunas, filtros e visões salvas ficam na tabela `configuracao` (`GET/PUT /preferencias/:chave`), não no `localStorage`: a porta da API muda a cada abertura, e com ela a origem da página.

**Integração com o Ubuntu sem permissões extras.** O app escreve `painel.json` (resumo do mês) ao fechar e pelo timer. A extensão do GNOME só lê esse arquivo (os dados) e `painel-config.json` (a aparência): não abre o banco nem usa a rede. A aparência é gravada pelo app (aba Ubuntu) ou pelas preferências da própria extensão (`prefs.js`), sempre trocando o arquivo por inteiro; a extensão observa os dois arquivos e se atualiza na hora. O atalho "Adicionar gasto" executa `prumo --novo-rapido`, que abre só uma janela pequena com o formulário (a tela serve o mesmo formulário em `#/novo`), sem a janela principal; se o app já está aberto, a instância em execução abre a janelinha. `prumo --novo` continua abrindo a janela principal já no cadastro rápido. O timer é uma unidade do systemd **do usuário**, criada só quando a pessoa clica "Ligar".

## Fluxo de uma ação

Registrar o pagamento de uma parcela:

1. A tela chama `POST /pagamentos` com o token.
2. O controller valida o corpo com o schema Zod do `core`.
3. `FinancasService.registrarPagamento` confere que a compra existe, usa o valor da parcela e a data de hoje, e grava pelo repositório.
4. Erros de negócio (`ErroDeNegocio`) viram respostas 404 ou 422; erros de validação, 400.

O MCP faz o mesmo caminho, a partir do passo 3.

## Banco de dados

Tabelas: `contas`, `categorias`, `lancamentos_fixos`, `compras`, `recebiveis`, `pagamentos` (única por origem, id e mês), `metas` e `configuracao` (saldo inicial e preferências). Versão atual do esquema: 3.

O banco fica em `~/.local/share/financas/financas.db` (variável `FINANCAS_DB` troca o caminho). O nome da pasta continua `financas` desde as primeiras versões, para não mover os dados de quem já usava.

## Testes

- `core`: regras de cálculo, services (repositório em memória) e o banco SQLite de verdade (inclui atualização de um banco antigo).
- `api`: rotas, autenticação, erros e entrega da tela.
- `mcp`: ferramentas e o fluxo de confirmação.
- `web`: formatação, impacto no mês, CSV, visões.
- `desktop`: geração das unidades do systemd.
- `gnome-extension`: textos do painel (a parte que não depende do GNOME).
- `scripts/testar-instalacao.sh`: instalação, uso, atualização e remoção do `.deb` num Ubuntu limpo (Docker).

## Empacotamento

`pnpm pacote` compila a tela e o MCP, empacota o Electron com o `electron-builder` e gera `release/prumo_<versão>_amd64.deb`. Em `/opt/Prumo/resources` seguem a tela (`tela/`), o MCP (`mcp/main.js`), o script de manutenção (`manutencao/main.cjs`) e a extensão (`gnome-extension/`). O MCP e a manutenção rodam com o próprio executável do app como Node (`ELECTRON_RUN_AS_NODE=1`), então ninguém precisa instalar Node.js para usá-los.
