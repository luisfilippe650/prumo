/** Tradução para o inglês. A chave é o texto original em português. */
export const EN: Record<string, string> = {
  // Menu e abas
  Resumo: "Summary", Compras: "Purchases", "A receber": "Receivable", Gráficos: "Charts", Metas: "Goals", Claude: "Claude", Ubuntu: "Ubuntu", Sobre: "About", Cadastros: "Setup",
  Novo: "New", Desfazer: "Undo", "Cadastro desfeito": "Entry undone", "“{descricao}” cadastrada": "“{descricao}” added",
  "Carregando…": "Loading…", Apagar: "Delete", Cancelar: "Cancel", Salvar: "Save", Adicionar: "Add", Cadastrar: "Add", Continuar: "Continue", Voltar: "Back", Remover: "Remove", Instalar: "Install",
  "Mês anterior": "Previous month", "Próximo mês": "Next month",

  // Tabelas e visões
  Filtrar: "Filter", "Ordenar por": "Sort by", "Ordem de cadastro": "Order added", Colunas: "Columns", "Visões salvas": "Saved views", "Minhas visões": "My views", "Salvar visão": "Save view", "Nome da visão": "View name", Restaurar: "Reset",
  "Marque as colunas que quer ver e use as setas para mudar a ordem.": "Tick the columns you want and use the arrows to reorder them.",
  "Mover {nome} para a esquerda": "Move {nome} left", "Mover {nome} para a direita": "Move {nome} right", "Apagar a visão {nome}": "Delete view {nome}",

  // Cadastro rápido
  "Nova compra": "New purchase", "Digite o valor da parcela, por exemplo 59,90": "Enter the installment amount, for example 59.90",
  "O número de parcelas vai de 1 a 120": "The number of installments goes from 1 to 120",
  "Cadastre uma conta em Cadastros antes de registrar compras": "Add an account in Setup before adding purchases",
  "Cadastre uma conta ou cartão em Cadastros antes de registrar compras.": "Add an account or card in Setup before adding purchases.",
  Descrição: "Description", "Valor da parcela (R$)": "Installment amount (R$)", Parcelas: "Installments", Conta: "Account", "Menos opções": "Fewer options", "Mais opções": "More options",
  "Primeira parcela em": "First installment in", Categoria: "Category", "Sem categoria": "No category", "Dividir com": "Split with", "Nome da pessoa": "Person's name", "Total da compra": "Purchase total",
  "Sobra em {mes}": "Left over in {mes}", "Acumulado em {mes}": "Accumulated in {mes}", para: "to",

  // Cartões, gráficos
  "Faturas por cartão": "Statements by card", Cartões: "Cards", Pronto: "Done", "Escolher cartões": "Choose cards", "Marque os cartões que quer ver no início.": "Tick the cards you want on the summary.",
  "Nenhum cartão selecionado.": "No card selected.", "Sem parcelas neste mês": "No installments this month", "Fatura paga": "Statement paid",
  "Falta pagar {valor} · vence dia {dia}": "{valor} left to pay · due on day {dia}", "Acumulado mês a mês": "Accumulated month by month",

  // Exportação
  compras: "purchases", "a-receber": "receivable", projecao: "projection",
  Compra: "Purchase", "Valor da parcela": "Installment amount", "Total de parcelas": "Total installments", "Parcela atual": "Current installment", "Parcelas restantes": "Installments left",
  "Primeira parcela": "First installment", "Última parcela": "Last installment", Pessoa: "Person", Parcela: "Installment", Mês: "Month", Situação: "Status",
  Rendas: "Income", Faturas: "Statements", "Gastos fixos": "Fixed expenses", Sobra: "Left over", Acumulado: "Accumulated",
  "Compras (CSV)": "Purchases (CSV)", "A receber (CSV)": "Receivable (CSV)", "Projeção de 12 meses (CSV)": "12-month projection (CSV)",
  pago: "paid", pendente: "pending", atrasado: "overdue",

  // Cadastros
  "Digite o valor no formato 1.234,56": "Enter the amount like 1,234.56", "Saldo inicial": "Starting balance",
  "Quanto você tinha no começo do mês escolhido. O acumulado parte daqui.": "How much you had at the start of the chosen month. The accumulated total starts here.",
  "Atual: {valor} em {mes}": "Current: {valor} in {mes}", "Valor (R$)": "Amount (R$)", "Contas e cartões": "Accounts and cards", "vence dia {dia}": "due on day {dia}",
  Nome: "Name", "Dia do vencimento": "Due day", Categorias: "Categories", "Categorias mostram para onde vai o dinheiro.": "Categories show where the money goes.",
  "Adicionar categorias sugeridas": "Add suggested categories", "Rendas e gastos fixos": "Income and fixed expenses", renda: "income", gasto: "expense", "de {mes}": "from {mes}", "até {mes}": "until {mes}",
  Tipo: "Type", Renda: "Income", Gasto: "Expense", "Categoria (só gastos)": "Category (expenses only)", "Valor mensal (R$)": "Monthly amount (R$)", "Começa em": "Starts in", "Termina em (opcional)": "Ends in (optional)",
  Exportar: "Export", "Planilhas CSV abrem no Excel e no LibreOffice. Para um PDF, use “Imprimir” e escolha salvar como PDF.": "CSV spreadsheets open in Excel and LibreOffice. For a PDF, use “Print” and choose save as PDF.",
  "Imprimir ou salvar em PDF": "Print or save as PDF",
  // Categorias sugeridas (viram dados ao serem criadas)
  Moradia: "Housing", Alimentação: "Food", Transporte: "Transport", Lazer: "Leisure", Saúde: "Health", Assinaturas: "Subscriptions",

  // Claude
  "Opcional. Conecte o Claude Desktop para perguntar “quanto sobra em março?” ou cadastrar uma compra conversando.": "Optional. Connect Claude Desktop to ask “how much is left in March?” or add a purchase by chatting.",
  "Por padrão, o Claude mostra o que vai gravar e espera o seu sim. Ele pode cadastrar e atualizar, mas não consegue apagar nada.": "By default, Claude shows what it will save and waits for your yes. It can add and update, but it cannot delete anything.",
  "Esta configuração só está disponível no aplicativo instalado.": "This setting is only available in the installed app.",
  "Abra o Claude Desktop e vá em Configurações, Desenvolvedor, Editar configuração.": "Open Claude Desktop and go to Settings, Developer, Edit config.",
  "No arquivo {arquivo}, cole o trecho abaixo dentro das chaves principais. Se já houver mcpServers, acrescente só a entrada financas.": "In the file {arquivo}, paste the snippet below inside the main braces. If mcpServers already exists, add only the financas entry.",
  "Feche o Claude Desktop por completo e abra de novo.": "Quit Claude Desktop completely and open it again.",
  Gravação: "Saving", "Deixar o Claude gravar sem pedir confirmação": "Let Claude save without asking for confirmation",
  "Para cadastro rápido: compras, pagamentos e metas entram na hora. Ele continua sem poder apagar, e você desfaz pelo app.": "For quick entry: purchases, payments and goals are saved right away. It still cannot delete, and you can undo in the app.",
  "As conversas com o Claude passam pelo serviço dele, fora do seu computador. Não coloque número de cartão, senha ou CPF no app.": "Conversations with Claude go through its service, outside your computer. Do not put card numbers, passwords or ID numbers in the app.",
  Copiado: "Copied", "Copiar configuração": "Copy configuration",

  // Compras
  "{atual} de {total}": "{atual} of {total}", "Começa em {mes}": "Starts in {mes}", Concluída: "Finished", "sem categoria": "no category", "Termina em": "Ends in", "Este mês": "This month", paga: "paid",
  "Compras parceladas": "Installment purchases", "Nenhuma compra parcelada ainda. Use “Novo” (Ctrl+N) para cadastrar a primeira.": "No installment purchases yet. Use “New” (Ctrl+N) to add the first one.",
  "Filtrar compras": "Filter purchases", "Paga ✓": "Paid ✓", "Marcar paga": "Mark paid",
  "Apagar \"{nome}\"? Isso apaga também o valor a receber ligado a ela.": "Delete \"{nome}\"? This also deletes the receivable linked to it.", "Nenhuma compra com esse filtro.": "No purchases match this filter.",

  // Gráficos
  "Acumulado nos próximos {n} meses": "Accumulated over the next {n} months", "Total das faturas por mês": "Total statements per month", "Gastos por categoria": "Spending by category",
  "Nenhum gasto em {mes}.": "No spending in {mes}.", "Mês a mês": "Month by month",

  // Ubuntu
  "Estas opções só existem no aplicativo instalado.": "These options only exist in the installed app.",
  "Opcional. Nada aqui é ligado sem você pedir, e dá para desfazer.": "Optional. Nothing here is turned on unless you ask, and it can be undone.",
  "Backup e painel automáticos": "Automatic backup and panel", "Manutenção diária": "Daily maintenance",
  "Um timer do systemd atualiza os dados do painel todo dia e copia o banco toda semana. Guarda as 8 últimas cópias em": "A systemd timer updates the panel data every day and copies the database every week. It keeps the last 8 copies in",
  "Copie essa pasta de vez em quando para um pendrive ou para a nuvem: um backup no mesmo computador não protege de um disco com defeito.": "Copy this folder to a USB drive or the cloud now and then: a backup on the same computer does not protect against a failing disk.",
  Ligado: "On", Desligado: "Off", Desligar: "Turn off", Ligar: "Turn on", "O systemd de usuário não está disponível neste computador.": "The user systemd is not available on this computer.",
  "Painel do GNOME": "GNOME panel", "Sobra do mês na barra superior": "Monthly balance in the top bar",
  "Mostra quanto sobra e a fatura de cada cartão. Só lê o resumo gerado pelo app: não altera nada.": "Shows what is left over and each card's statement. It only reads the summary made by the app: it changes nothing.",
  "Depois de instalar, pode ser preciso sair da sessão e entrar de novo.": "After installing, you may need to log out and back in.",
  Ativa: "Active", Instalada: "Installed", "Não instalada": "Not installed", "O GNOME Shell não foi encontrado neste computador.": "GNOME Shell was not found on this computer.",
  "A extensão lê dados que o app atualiza ao fechar. Ligue a manutenção diária para mantê-los em dia.": "The extension reads data the app updates on close. Turn on daily maintenance to keep it current.",

  // Metas
  "Meta concluída": "Goal reached", "O prazo ({mes}) já passou · faltam {valor}": "The deadline ({mes}) has passed · {valor} to go",
  "Faltam {falta} · guardando {porMes} por mês você chega em {mes}": "{falta} to go · saving {porMes} a month you get there in {mes}",
  "Digite os valores no formato 1.200,00": "Enter the amounts like 1,200.00", "Digite quanto você guardou, por exemplo 200,00": "Enter how much you saved, for example 200.00",
  "Nenhuma meta ainda. Crie a primeira abaixo, por exemplo uma reserva de emergência.": "No goals yet. Create the first one below, for example an emergency fund.",
  "{guardado} de {alvo} · prazo {mes}": "{guardado} of {alvo} · deadline {mes}", "Apagar a meta \"{nome}\"?": "Delete the goal \"{nome}\"?", "Progresso de {nome}": "Progress of {nome}",
  "R$ guardados agora": "R$ saved now", "Quanto você guardou em {nome}": "How much you saved in {nome}", Guardei: "I saved", "Nova meta": "New goal", "Reserva de emergência": "Emergency fund",
  "Valor da meta (R$)": "Goal amount (R$)", Prazo: "Deadline", "Já guardado (R$, opcional)": "Already saved (R$, optional)", "Criar meta": "Create goal",

  // Primeira abertura
  "Digite o saldo no formato 1.234,56. Se estiver zerado, digite 0.": "Enter the balance like 1,234.56. If it is zero, enter 0.", "Digite a renda no formato 3.500,00": "Enter the income like 3,500.00", Salário: "Salary",
  "A parcela atual precisa estar entre 1 e o total de parcelas": "The current installment must be between 1 and the total number of installments",
  "Passo {atual} de {total}": "Step {atual} of {total}", "Saldo e renda": "Balance and income", "Parcelas em andamento": "Installments in progress",
  "Vamos começar": "Let's get started", "Três perguntas rápidas para o app já mostrar quanto sobra no mês. Tudo fica só neste computador.": "Three quick questions so the app can show what is left each month. Everything stays on this computer.",
  "Quanto você tem hoje, somando suas contas? (R$)": "How much do you have today, across your accounts? (R$)", "Quanto você recebe por mês? (R$, opcional)": "How much do you earn per month? (R$, optional)",
  "Criar categorias sugeridas ({lista})": "Create suggested categories ({lista})", "Cadastre os cartões ou contas onde caem as faturas. Dá para adicionar outros depois.": "Add the cards or accounts that receive your statements. You can add more later.",
  "Cartão Roxo": "Purple Card", "Compras que você ainda está pagando. Informe em qual parcela está hoje e o app calcula quando termina.": "Purchases you are still paying off. Say which installment you are on and the app works out when it ends.",
  "parcela {atual} de {total}": "installment {atual} of {total}", "Volte e cadastre ao menos uma conta para registrar parcelas. Você também pode pular esta etapa.": "Go back and add at least one account to record installments. You can also skip this step.",
  "Começar a usar": "Start using", "59,90": "59.90", "1.500,00": "1,500.00", "3.500,00": "3,500.00",

  // A receber
  Quitado: "Paid off", Atrasado: "Overdue", "Em dia": "On track", "Tudo recebido": "All received", "falta {valor}": "{valor} to go", "Falta receber": "Left to receive",
  "{n} recebida": "{n} received", "{n} recebidas": "{n} received", "{n} atrasada": "{n} overdue", "{n} atrasadas": "{n} overdue",
  "Digite o valor da parcela, por exemplo 150,00": "Enter the installment amount, for example 150.00", "Ninguém te deve nada por enquanto.": "Nobody owes you anything for now.",
  "Falta receber {valor} no total.": "{valor} left to receive in total.", "Filtrar recebimentos": "Filter receivables", "{total}x de {valor} · termina em {mes}": "{total}x of {valor} · ends in {mes}",
  "Apagar o valor a receber de {nome}?": "Delete the amount receivable from {nome}?", "Desfazer esse recebimento?": "Undo this payment received?",
  "Recebido — clique para desfazer": "Received — click to undo", "Clique para marcar como recebido": "Click to mark as received", "este mês": "this month",
  "Novo valor a receber": "New receivable", "Nº de parcelas": "No. of installments",

  // Resumo
  "Resumo do mês": "Monthly summary", "Sobra do mês": "Left over this month", "Acumulado até aqui: {valor}": "Accumulated so far: {valor}",
  "{valor} a receber está atrasado e não entra na sobra.": "{valor} receivable is overdue and is not counted in what is left.",
  "A receber de outras pessoas": "Receivable from other people", "Faturas das compras parceladas": "Installment purchase statements",

  // Sobre
  Configurações: "Settings", Idioma: "Language", "Versão {versao}": "Version {versao}", "Finanças pessoais, sempre no prumo.": "Personal finance, always in balance.",
  "Para que serve": "What it is for", "O Prumo mostra quanto sobra em cada mês, quando cada parcela termina e quem ainda precisa te pagar.": "Prumo shows what is left each month, when each installment ends and who still owes you.",
  "Tudo fica neste computador: não há conta, login nem envio de dados pela internet.": "Everything stays on this computer: no account, no login, no data sent over the internet.",
  "O nome vem do fio de prumo, que aponta sempre para o chão: aqui, a direção certa para o seu dinheiro.": "The name comes from the plumb line, which always points to the ground: here, the right direction for your money.",
  "Seus dados": "Your data", "Banco de dados": "Database", "Backups semanais": "Weekly backups", Autor: "Author", "Perfil no LinkedIn": "LinkedIn profile", "Código-fonte": "Source code", Licença: "License", "{licenca}, código aberto": "{licenca}, open source",
  // Aparência do painel do GNOME
  "Aparência no painel": "Panel appearance", "Como aparece": "How it appears", "O que mostrar": "What to show",
  "Só o valor": "Value only", "Só o logo do Prumo": "Prumo logo only", "Logo e valor": "Logo and value", "Barra do quanto da renda já foi gasto": "Bar of how much income is spent",
  "Faturas do mês": "This month's statements", "% da renda já gasta": "% of income spent",
  "Preto e branco (sem cores no painel)": "Black and white (no colors in the panel)", "Atalho “Adicionar gasto” no menu do painel": "“Add expense” shortcut in the panel menu",
};
