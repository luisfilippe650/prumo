# Plano de construção do app de finanças

Versão em texto do PDF "Plano de construção do app de finanças" (28/12/2026), com as mudanças
combinadas depois. Mudanças em relação ao PDF estão marcadas com **(novo)**.

## Objetivo e escopo

A primeira versão responde a três perguntas: quanto sobra no mês, quando cada parcela termina e
quem ainda precisa me pagar. É um aplicativo desktop para Ubuntu, instalado por um pacote `.deb`,
com os dados guardados só no computador de quem usa.

**Entra na primeira versão**

- Cadastro de rendas, contas fixas, compras parceladas e valores a receber
- Projeção mensal com sobra e acumulado
- Simulação: trocar um valor e ver o efeito nos meses seguintes, sem salvar
- Consulta e alterações pelo Claude, usando MCP local
- Janela desktop com visual limpo, no estilo Apple (decisão posterior ao PDF, que dizia Notion), e ícone no menu de aplicativos
- **(novo)** Cadastro rápido (`Ctrl+N`) com impacto no mês e desfazer
- **(novo)** Categorias para compras e gastos fixos
- **(novo)** Metas com nome, valor, prazo e progresso
- **(novo)** Gráficos: acumulado (linha), faturas por mês (barras), gastos por categoria (barras horizontais)
- **(novo)** Personalização das tabelas: mostrar, ocultar e reordenar colunas; filtrar, ordenar e salvar visões
- **(novo)** Escolher quais cartões aparecem no início

**Fica para depois**

- Painel no calendário do GNOME
- Exportação em PDF e CSV
- Login, vários usuários, acesso pela internet e conexão com bancos
- Colunas com tipos livres, fórmulas e editor de blocos

## Arquitetura

O servidor MCP funciona como mais um controller: recebe o pedido do Claude, valida e chama os
mesmos services da API. A regra de cálculo existe em um só lugar.

```
Tela React ─► API Fastify (router/controller) ─┐
Claude Desktop ─► Servidor MCP (stdio) ────────┴─► Services ─► Repositories ─► SQLite
```

Princípios de código: simples, legível, clean code, sem abstração antes da necessidade. Corrigir
conforme os problemas aparecerem.

## Pastas

```
apps/desktop   Electron: janela, ciclo de vida e pacote .deb (Etapa 6)
apps/api       routers, controllers e início do Fastify
apps/mcp       ferramentas e início do servidor MCP
apps/web       tela em React
packages/core  services, repositories, dtos (Zod), migrations
data/          banco de desenvolvimento, fora do Git
```

`core` não importa Fastify nem MCP, então os cálculos testam sem subir servidor.

## Dados e regras de cálculo

Tabelas do PDF: `contas`, `lancamentos_fixos`, `compras`, `recebiveis`, `pagamentos`.
Adicionada na implementação: `configuracao` (chave/valor), usada para o saldo inicial.

**(novo)** Tabelas e colunas das novas funções, sempre por migration nova, nunca editando a anterior:

| Migration | Mudança |
|---|---|
| 002 | tabela `categorias` (`id`, `nome` único); coluna `categoria_id` (opcional) em `compras` e `lancamentos_fixos` |
| 003 | tabela `metas` (`id`, `nome`, `valor_alvo_centavos`, `prazo` AAAA-MM, `guardado_centavos`) |

Preferências de tela (visões salvas, cartões do início) ficam na `configuracao`, via API, e não no
`localStorage`: a porta da API muda a cada abertura, o que mudaria a origem da página e perderia
os dados.

Regras do service:

1. Dinheiro em centavos inteiros.
2. A parcela `n` cai em `primeiro_mes + (n - 1)`.
3. Sobra do mês = renda e recebíveis menos faturas e gastos fixos.
4. Acumulado = acumulado anterior + sobra, a partir de um saldo inicial informado.
5. Divisão com outra pessoa: a fatura continua inteira; a parte da outra pessoa entra como recebível. Recebível de mês passado e não pago fica fora da sobra.
6. Centavo ímpar fica comigo (37499 vira 18750 para mim e 18749 para a outra pessoa).
7. Simulação não grava.

## API e ferramentas do Claude

| Ação | Rota | Ferramenta MCP | Altera dados |
|---|---|---|---|
| Resumo do mês | `GET /resumo/:mes` | `resumo_do_mes` | Não |
| Projetar meses | `GET /projecao` | `projetar_meses` | Não |
| Listar parcelas | `GET /compras` | `listar_parcelas` | Não |
| Simular mudança | `POST /simulacoes` | `simular_mudanca` | Não |
| Cadastrar compra | `POST /compras` | `cadastrar_compra` | Sim |
| Registrar pagamento | `POST /pagamentos` | `registrar_pagamento` | Sim |

Alterações pedem confirmação (`confirmado=true` depois do sim do usuário). O Claude não apaga nada
na primeira versão. Número de cartão, senha e CPF não entram no app.

## Etapas de construção

- [x] **0.** Provar a conexão com o Claude (servidor MCP com `ping`)
- [x] **1.** Regras de cálculo (`core`)
- [x] **2.** Banco de dados (migrations, repositories, seed)
- [x] **3.** API Fastify
- [x] **4.** Ferramentas MCP
- [x] **5.** Tela em React
- [x] **5b. (novo)** Melhorias da tela, em entregas pequenas (abaixo)
- [x] **6.** Aplicativo Electron e pacote `.deb` (falta testar instalação em Ubuntu limpo)
- [ ] **7.** Integração com o Ubuntu (timer systemd, extensão do GNOME) e exportação

### Etapa 5b: entregas

1. **Cadastro rápido:** `Ctrl+N` e botão "Novo" em qualquer tela; campos iniciais descrição, valor, parcelas e conta; resto em "Mais opções"; lembra a última conta; mostra o impacto no mês antes de salvar; desfazer depois de salvar.
2. **Categorias:** migration 002, service, API, campo no cadastro e gestão em Cadastros.
3. **Gráficos:** faturas por mês (barras) e gastos por categoria (barras horizontais, ordem decrescente).
4. **Organização:** parcela atual nas compras e situação geral de cada pessoa em A receber.
5. **Metas:** migration 003, service, API e tela.
6. **Personalização das tabelas:** colunas, filtros, ordenação e visões salvas em Compras e A receber.
7. **Cartões no início:** bloco no Resumo e escolha de quais cartões aparecem.

As entregas 1 a 4 vêm antes da Etapa 6; as 5 a 7 depois do primeiro `.deb`.

## Riscos

| Risco | Como reduzir |
|---|---|
| Plano gratuito sem MCP local | Testar na etapa 0; a tela funciona sem o Claude |
| Claude Desktop para Linux em beta | Manter o MCP como entrada opcional |
| API e MCP gravando ao mesmo tempo | Modo WAL do SQLite e transações curtas |
| Logs quebrando o MCP | stdio usa a saída padrão para o protocolo; logs vão para `stderr` |
| Atualização do GNOME quebrar a extensão | Deixar por último, só leitura |
| Perder os dados | Copiar o banco toda semana, fora do computador |
| Dados pessoais no GitHub | Só dados fictícios no seed e nos testes |
