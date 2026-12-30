<p align="center"><b>Português</b> · <a href="README.en.md">English</a></p>

<p align="center">
  <img src="docs/marca/prumo.svg" alt="Prumo" width="128" height="128">
</p>

<h1 align="center">Prumo</h1>

<p align="center">
  Finanças pessoais, sempre no prumo.<br>
  Quanto sobra no mês, quando cada parcela termina e quem ainda precisa te pagar.
</p>

<p align="center">
  <img src="docs/imagens/demo.gif" alt="Demonstração: importar um extrato, ver a sobra do mês mudar e abrir gráficos e saúde financeira" width="760">
</p>

## Para que foi criado

Planilhas de gastos respondem "quanto eu gastei?". O Prumo responde a pergunta que de fato pesa no fim do mês: **quanto vai sobrar?**

Ele nasceu de uma situação comum no Brasil: compras no cartão em várias parcelas, algumas divididas com outra pessoa ("passa no meu cartão que eu te pago em 3 vezes"). Em poucos meses você perde a conta de quando cada parcela termina e de quem já pagou o quê. O Prumo guarda isso e projeta os meses seguintes.

- **Sobra do mês e acumulado**, mês a mês, olhando para frente.
- **Parcelas**: em qual parcela cada compra está e em que mês termina.
- **A receber**: quanto cada pessoa te deve, o que já pagou e o que está atrasado.
- **Simulação**: "e se eu trocar esse valor?" mostra o efeito nos meses seguintes sem gravar nada (no cadastro rápido e pelo Claude).
- **Metas** de economia com prazo, progresso e quanto guardar por mês.
- **Orçamento por categoria** ("Lazer: R$ 300 por mês"), com barra de uso no resumo e aviso ao chegar perto do limite.
- **Posso comprar?** Digite o preço e veja o efeito nos próximos 12 meses, comparando 1x, 3x, 6x… e o **quanto dá para gastar por dia** até o fim do mês.
- **Importar extrato** do banco (OFX ou CSV de Nubank, Inter, C6, Mercado Pago…), com categoria sugerida em cada linha, revisando tudo antes de gravar.
- **Saúde financeira** com sugestões do que melhorar, **gráficos interativos** e **relatório do mês em PDF**.
- **Conversa com o Claude** (opcional): pergunte "quanto sobra em março?" ou cadastre uma compra conversando.

O nome vem do fio de prumo, a ferramenta de pedreiro que aponta sempre para baixo. O pêndulo do logo balança como as contas variam de mês a mês, mas volta ao centro.

**Tudo fica no seu computador.** Não há conta, login, nuvem nem envio de dados pela internet. A única consulta externa é o botão **Verificar agora**, em Sobre, que pergunta ao GitHub qual é a versão mais recente (só quando você clica, sem enviar nenhum dado seu).

## Capturas de tela

| Resumo do mês | Orçamento por categoria |
|---|---|
| ![Resumo](docs/imagens/resumo.png) | ![Orçamento](docs/imagens/orcamento.png) |
| **Compras parceladas** | **A receber** |
| ![Compras](docs/imagens/compras.png) | ![A receber](docs/imagens/a-receber.png) |
| **Gráficos** | **Saúde financeira** |
| ![Gráficos](docs/imagens/graficos.png) | ![Saúde](docs/imagens/saude.png) |
| **Metas** | **Sobre e atualizações** |
| ![Metas](docs/imagens/metas.png) | ![Sobre](docs/imagens/sobre.png) |

As capturas mostram a interface em inglês (o app segue o idioma do sistema ou o que você escolher em **Sobre**). Os dados das imagens são fictícios.

## Instalação (Ubuntu)

A forma mais simples é baixar o `.deb` (ou o AppImage) na página de [Releases](https://github.com/luisfilippe650/app_financias/releases). Se ainda não houver um release, use o script abaixo.

Requisitos: Ubuntu x64. O pacote é testado no Ubuntu 24.04 e deve funcionar no 22.04 ou mais novo.

### Instalar com um comando

```bash
git clone https://github.com/luisfilippe650/app_financias.git
cd app_financias
./scripts/instalar.sh
```

O script confere o Node.js e o pnpm, gera o pacote `.deb` e instala (pede a senha de administrador). Para isso você precisa de [Node.js](https://nodejs.org) 22.13 ou mais novo e do pnpm (`npm install -g pnpm`).

Depois, abra **Prumo** no menu de aplicativos, ou rode `prumo` no terminal.

Prefere não instalar? Cada release também traz um **AppImage** (`prumo_<versão>_x86_64.AppImage`): dê permissão de execução (`chmod +x`) e abra. No Ubuntu 24.04 ele precisa do `libfuse2t64` (`sudo apt install libfuse2t64`) e, por causa da restrição de sandbox do sistema, pode exigir `--no-sandbox` na primeira execução. Quem usa o AppImage atualiza trocando o arquivo; o botão "Baixar e instalar" é só para a versão instalada pelo `.deb`.

Já tem um arquivo `.deb`? Instale direto:

```bash
./scripts/instalar.sh caminho/do/prumo_0.1.0_amd64.deb
```

### Testar a instalação sem mexer no seu computador

Você pode conferir o pacote num Ubuntu limpo, dentro de um contêiner Docker descartável:

```bash
./scripts/testar-instalacao.sh
```

O teste instala o pacote, abre o app, roda a manutenção, atualiza (instala por cima) e remove, e confere que seus dados sobrevivem. No final ele diz `TUDO CERTO` ou aponta o que falhou. Use `IMAGEM=ubuntu:22.04 ./scripts/testar-instalacao.sh` para testar em outra versão.

### Remover

```bash
./scripts/instalar.sh remover
```

Seus dados em `~/.local/share/financas/` ficam intactos.

## Primeiros passos

Na primeira abertura, o Prumo faz três perguntas rápidas: quanto você tem hoje, quanto recebe por mês, e quais são seus cartões e parcelas em andamento. Depois disso você já vê a sobra do mês.

Para cadastrar uma compra em qualquer tela, use **Ctrl+N**. O Prumo mostra o impacto no mês antes de salvar e permite desfazer logo depois.

O guia completo está em [docs/USO.md](docs/USO.md).

## Usando com o Claude (opcional)

O Prumo inclui um servidor [MCP](https://modelcontextprotocol.io) local. Ele deixa o Claude Desktop consultar seus dados e, **só com a sua confirmação**, cadastrar compras e registrar pagamentos. O Claude não tem ferramenta para apagar nada. Se preferir cadastro rápido, a aba **Claude** tem a opção (desligada por padrão) de gravar sem pedir confirmação.

1. No Prumo, abra a aba **Claude** e clique em "Copiar configuração".
2. No Claude Desktop, abra Configurações, Desenvolvedor, Editar configuração, e cole o trecho no arquivo.
3. Feche o Claude Desktop por completo e abra de novo.

Exemplos de perguntas: "quanto sobra em março?", "quando terminam minhas parcelas?", "e se a parcela do notebook subir para 500?", "mostre minhas metas".

> As conversas com o Claude passam pelo serviço do Claude, fora do seu computador. Não digite número de cartão, senha ou CPF no Prumo nem no chat.

## Integração com o Ubuntu (opcional)

Na aba **Ubuntu**, dois botões (nada liga sozinho):

- **Manutenção diária**: um timer do systemd (do seu usuário) atualiza o resumo para o painel e faz um backup do banco toda semana, guardando os 8 últimos em `~/.local/share/financas/backups`.
- **Painel do GNOME**: uma extensão somente leitura mostra na barra superior a sobra do mês, o acumulado, as faturas ou o percentual da renda já gasto, com barra de progresso colorida, logo opcional, modo preto e branco e atalho "Adicionar gasto" que abre o cadastro rápido. Pode ser configurada no app ou no Gerenciador de Extensões.

Faça uma cópia da pasta de backups de vez em quando para um pendrive ou para a nuvem. Um backup no mesmo disco não protege de um disco com defeito.

## Exportar

Em **Cadastros, Exportar**: planilhas CSV de compras, de valores a receber e da projeção de 12 meses (abrem no Excel e no LibreOffice). O resumo do mês sai em PDF pelo botão **Salvar em PDF**, na tela Resumo.

## Seus dados e privacidade

- O banco é um arquivo SQLite em `~/.local/share/financas/financas.db`.
- A API local escuta só em `127.0.0.1`, com um token novo a cada abertura. Nada fica acessível pela rede.
- O app não carrega nenhum site nem faz chamadas externas.
- Não guarde dados de cartão, senhas ou documentos no Prumo. Ele só precisa de nomes e valores.

## Para quem quer contribuir

O código é aberto e o projeto é pequeno de propósito: TypeScript, pnpm workspaces, Electron, React, Fastify e SQLite.

```bash
pnpm install
pnpm -r typecheck && pnpm -r test
```

Veja [CONTRIBUTING.md](CONTRIBUTING.md) e [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Estrutura

```
apps/desktop         janela Electron, ciclo de vida e pacote .deb
apps/api             API local (Fastify)
apps/mcp             servidor MCP para o Claude
apps/web             tela (React)
apps/gnome-extension extensão do painel do GNOME
packages/core        regras, banco de dados e validações (sem Fastify nem MCP)
scripts/             instalar.sh e testar-instalacao.sh
docs/                guias, arquitetura, plano e marca
```

## Licença e créditos

Licença [MIT](LICENSE). Criado por [Luis Filippe](https://github.com/luisfilippe650) ([LinkedIn](https://www.linkedin.com/in/luis-filippe-reis-nogueira/)).

Feito com Electron, React, Vite, Fastify, SQLite, Zod, o SDK do Model Context Protocol e a fonte Inter (licença OFL).
