<p align="center"><a href="README.md">Português</a> · <b>English</b></p>

<p align="center">
  <img src="docs/marca/prumo.svg" alt="Prumo" width="128" height="128">
</p>

<h1 align="center">Prumo</h1>

<p align="center">
  Personal finance, always plumb.<br>
  How much is left this month, when each installment ends and who still owes you.
</p>

<p align="center">
  <img src="docs/imagens/demo.gif" alt="Demo: importing a bank statement, watching the monthly balance change, then opening charts and financial health" width="760">
</p>

> The app speaks Portuguese and English (it follows your system language, or pick one in **About**). The screenshots below use the English interface; category and card names in the sample data are in Portuguese. All data is fictitious.

## Why it exists

Expense spreadsheets answer "how much did I spend?". Prumo answers the question that really matters at the end of the month: **how much will be left?**

It started from a common situation in Brazil: card purchases split into many installments, some shared with someone else ("put it on your card, I'll pay you back in 3 times"). After a few months you lose track of when each installment ends and who has paid what. Prumo keeps that and projects the months ahead.

- **Monthly balance and running total**, month by month, looking forward.
- **Installments**: which installment each purchase is on and when it ends.
- **Receivables**: how much each person owes you, what they paid and what is overdue.
- **What-if simulation**: "what if I change this amount?" shows the effect on the following months without saving anything (in quick add and through Claude).
- **Savings goals** with a deadline, progress and how much to set aside per month.
- **Budget per category** ("Leisure: R$ 300 a month"), with a usage bar on the summary and a warning when you get close to the limit.
- **Can I afford it?** Type a price and see the effect on the next 12 months, comparing 1x, 3x, 6x… installments, plus **how much you can spend per day** until the month ends.
- **Statement import** from your bank (OFX or CSV from Nubank, Inter, C6, Mercado Pago…), with a suggested category on each line, reviewing everything before saving.
- **Financial health** with suggestions on what to improve, **interactive charts** and a **monthly PDF report**.
- **Chat with Claude** (optional): ask "how much is left in March?" or add a purchase by talking.

The name comes from the plumb line, the mason's tool that always points down. The pendulum in the logo swings like your accounts vary from month to month, but returns to the centre.

**Everything stays on your computer.** No account, login, cloud or data sent over the internet. The only external request is the **Check now** button in About, which asks GitHub for the latest version (only when you click, sending none of your data).

## Screenshots

| Monthly summary | Budget per category |
|---|---|
| ![Summary](docs/imagens/resumo.png) | ![Budget](docs/imagens/orcamento.png) |
| **Installment purchases** | **Receivables** |
| ![Purchases](docs/imagens/compras.png) | ![Receivables](docs/imagens/a-receber.png) |
| **Charts** | **Financial health** |
| ![Charts](docs/imagens/graficos.png) | ![Health](docs/imagens/saude.png) |
| **Goals** | **About and updates** |
| ![Goals](docs/imagens/metas.png) | ![About](docs/imagens/sobre.png) |


## Installation (Ubuntu)

The simplest way is to download the `.deb` (or the AppImage) from the [Releases](https://github.com/luisfilippe650/app_financias/releases) page. If there is no release yet, use the script below.

Requirements: Ubuntu x64. The package is tested on Ubuntu 24.04 and should work on 22.04 or newer.

### One-command install

```bash
git clone https://github.com/luisfilippe650/app_financias.git
cd app_financias
./scripts/instalar.sh
```

The script checks Node.js and pnpm, builds the `.deb` package and installs it (it asks for your administrator password). You need [Node.js](https://nodejs.org) 22.13 or newer and pnpm (`npm install -g pnpm`).

Then open **Prumo** from the applications menu, or run `prumo` in a terminal.

Prefer not to install? Each release also ships an **AppImage** (`prumo_<version>_x86_64.AppImage`): make it executable (`chmod +x`) and open it. On Ubuntu 24.04 it needs `libfuse2t64` (`sudo apt install libfuse2t64`) and, because of the system's sandbox restriction, may need `--no-sandbox` on the first run. AppImage users update by replacing the file; the "Download and install" button is only for the version installed from the `.deb`.

Already have a `.deb` file? Install it directly:

```bash
./scripts/instalar.sh path/to/prumo_0.1.0_amd64.deb
```

### Test the installation without touching your computer

You can check the package on a clean Ubuntu inside a disposable Docker container:

```bash
./scripts/testar-instalacao.sh
```

The test installs the package, opens the app, runs maintenance, upgrades (installs over it) and removes it, and checks that your data survives. At the end it prints `TUDO CERTO` or points at what failed. Use `IMAGEM=ubuntu:22.04 ./scripts/testar-instalacao.sh` to test another version.

### Remove

```bash
./scripts/instalar.sh remover
```

Your data in `~/.local/share/financas/` is left untouched.

## First steps

On first launch Prumo asks three quick questions: how much you have today, how much you earn per month, and which cards and installments are in progress. After that you can already see this month's balance.

To add a purchase from any screen, press **Ctrl+N**. Prumo shows the impact on the month before saving and lets you undo right after.

The full guide is in [docs/USO.md](docs/USO.md) (Portuguese).

## Using it with Claude (optional)

Prumo includes a local [MCP](https://modelcontextprotocol.io) server. It lets Claude Desktop read your data and, **only with your confirmation**, add purchases and record payments. Claude has no tool to delete anything. If you prefer quick entry, the **Claude** tab has an option (off by default) to save without asking for confirmation.

1. In Prumo, open the **Claude** tab and click "Copy configuration".
2. In Claude Desktop, open Settings, Developer, Edit config, and paste the snippet into the file.
3. Fully close Claude Desktop and open it again.

Example questions: "how much is left in March?", "when do my installments end?", "what if the notebook installment goes up to 500?", "show my goals".

> Conversations with Claude go through the Claude service, outside your computer. Do not type card numbers, passwords or tax IDs into Prumo or into the chat.

## Ubuntu integration (optional)

In the **Ubuntu** tab, two buttons (nothing turns on by itself):

- **Daily maintenance**: a systemd timer (for your user) refreshes the summary for the panel and makes a weekly database backup, keeping the last 8 in `~/.local/share/financas/backups`.
- **GNOME panel**: a read-only extension shows in the top bar the month's balance, the running total, card bills or the percentage of income already spent, with a coloured progress bar, optional logo, black-and-white mode and a per-day spending figure, the tightest budget category, upcoming card due dates, and "Add expense" and "Can I afford it?" shortcuts. It can be configured in the app or in the Extension Manager.

Copy the backup folder to a USB drive or to the cloud now and then. A backup on the same disk does not protect you from a failing disk.

## Export

In **Registers, Export**: CSV spreadsheets of purchases, receivables and the 12-month projection (they open in Excel and LibreOffice). The monthly summary exports to PDF with the **Save as PDF** button on the Summary screen.

## Your data and privacy

- The database is a SQLite file at `~/.local/share/financas/financas.db`.
- The local API listens only on `127.0.0.1`, with a new token on every launch. Nothing is reachable over the network.
- The app loads no website and makes no external calls, except the manual update check.
- Do not store card data, passwords or documents in Prumo. It only needs names and amounts.

## Contributing

The code is open and the project is deliberately small: TypeScript, pnpm workspaces, Electron, React, Fastify and SQLite.

```bash
pnpm install
pnpm -r typecheck && pnpm -r test
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/ARQUITETURA.md](docs/ARQUITETURA.md) (both in Portuguese).

## Structure

```
apps/desktop         Electron window, lifecycle and .deb package
apps/api             local API (Fastify)
apps/mcp             MCP server for Claude
apps/web             UI (React)
apps/gnome-extension GNOME panel extension
packages/core        rules, database and validation (no Fastify or MCP)
scripts/             instalar.sh and testar-instalacao.sh
docs/                guides, architecture, plan and brand
```

## License and credits

[MIT](LICENSE) license. Created by [Luis Filippe](https://github.com/luisfilippe650) ([LinkedIn](https://www.linkedin.com/in/luis-filippe-reis-nogueira/)).

Built with Electron, React, Vite, Fastify, SQLite, Zod, the Model Context Protocol SDK and the Inter typeface (OFL license).
