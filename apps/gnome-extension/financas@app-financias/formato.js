// Funções puras (sem GNOME), para poderem ser testadas com o Node.
// Também são usadas pela janela de preferências (prefs.js).

const DOIS_DIAS_EM_MS = 2 * 24 * 60 * 60 * 1000;

export const OPCOES = {
    idioma: ['pt', 'en'],
    exibicao: ['texto', 'barra', 'ambos'],
    valor: ['sobra', 'acumulado', 'faturas', 'gasto_do_salario', 'livre_por_dia'],
    percentual: ['gasto', 'restante'],
};

export const CONFIGURACAO_PADRAO = {
    idioma: 'pt',
    exibicao: 'texto',
    valor: 'sobra',
    percentual: 'gasto',
    mostrarIcone: true,
    monocromatico: false,
    adicaoRapida: true,
    corNoTexto: false,
};

/** Combinações prontas, aplicadas com um clique (no app e nas preferências da extensão). */
export const PREDEFINICOES = {
    // Logo, barra de quanto da renda foi gasta e o percentual ao lado.
    barra: {exibicao: 'ambos', valor: 'gasto_do_salario', percentual: 'gasto', mostrarIcone: true},
    // Só o valor que sobra, sem barra e sem logo.
    valor: {exibicao: 'texto', valor: 'sobra', mostrarIcone: false},
};

const BOOLEANOS = ['mostrarIcone', 'monocromatico', 'adicaoRapida', 'corNoTexto'];

/** Junta uma base com o que veio, descartando qualquer campo ou valor desconhecido. */
export function aplicarMudancas(base, mudancas) {
    const lido = mudancas && typeof mudancas === 'object' ? mudancas : {};
    const resultado = {...base};
    for (const campo of Object.keys(OPCOES)) {
        if (OPCOES[campo].includes(lido[campo])) resultado[campo] = lido[campo];
    }
    for (const campo of BOOLEANOS) {
        if (typeof lido[campo] === 'boolean') resultado[campo] = lido[campo];
    }
    return resultado;
}

/** Lê painel-config.json (escrito pelo app ou pelas preferências): o que for inválido volta ao padrão. */
export const lerConfiguracao = bruto => aplicarMudancas(CONFIGURACAO_PADRAO, bruto);

const MESES = {
    pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

const FORMATADORES = {
    pt: new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'}),
    en: new Intl.NumberFormat('en-US', {style: 'currency', currency: 'BRL'}),
};

const LOCALES = {pt: 'pt-BR', en: 'en-US'};

export const reais = (centavos, idioma = 'pt') => FORMATADORES[idioma].format(centavos / 100).replace(/\u00a0/g, ' ');

/** "2026-12" vira "dez/2026" (ou "Dec/2026"). */
export function nomeDoMes(mes, idioma = 'pt') {
    const [ano, numero] = mes.split('-');
    return `${MESES[idioma][Number(numero) - 1]}/${ano}`;
}

/** Quanto da renda do mês já está comprometido, em %. `null` quando não há renda cadastrada. */
export function percentualGasto(painel) {
    if (!(painel.rendasCentavos > 0) || typeof painel.gastosCentavos !== 'number') return null;
    return Math.max(0, Math.round(painel.gastosCentavos / painel.rendasCentavos * 100));
}

/** Cor da barra, do verde ao vermelho, conforme a parte da renda que já foi gasta. */
export function nivelDoGasto(gastoPercentual) {
    if (gastoPercentual >= 90) return 'critico';
    if (gastoPercentual >= 80) return 'alto';
    if (gastoPercentual >= 60) return 'medio';
    return 'baixo';
}

/** Cor da barra do orçamento: verde até 80% do limite, laranja até 100% e vermelho depois. */
export function nivelDoOrcamento(percentual) {
    if (percentual >= 100) return 'critico';
    return percentual >= 80 ? 'alto' : 'baixo';
}

const DIAS_DE_ANTECEDENCIA = 7;

/**
 * Faturas com valor a pagar que vencem nos próximos 7 dias (ou já venceram neste mês), da mais urgente para a mais distante.
 * `dias` é negativo quando o vencimento já passou.
 */
export function proximosVencimentos(cartoes, agora) {
    return (cartoes ?? [])
        .filter(c => c.pendenteCentavos > 0 && Number.isInteger(c.diaVencimento))
        .map(c => ({nome: c.nome, pendenteCentavos: c.pendenteCentavos, dias: c.diaVencimento - agora.getDate()}))
        .filter(c => c.dias <= DIAS_DE_ANTECEDENCIA)
        .sort((a, b) => a.dias - b.dias);
}

const TEXTOS = {
    pt: {
        sobraDe: (mes, valor) => `Sobra de ${mes}: ${valor}`,
        acumulado: valor => `Acumulado: ${valor}`,
        porDia: valor => `${valor}/dia`,
        livrePorDia: (valor, dias) => `Dá para gastar ${valor} por dia (faltam ${dias} dias)`,
        atrasado: valor => `Atrasado a receber: ${valor}`,
        orcamentoTitulo: nome => `Orçamento de ${nome}`,
        orcamentoLegenda: pct => `${pct}% do limite do mês`,
        vencimentos: 'Próximos vencimentos',
        vence: (nome, valor, dias) => `${nome}: ${valor} ${dias < 0 ? `venceu há ${-dias} ${-dias === 1 ? 'dia' : 'dias'}` : dias === 0 ? 'vence hoje' : dias === 1 ? 'vence amanhã' : `vence em ${dias} dias`}`,
        possoComprar: 'Posso comprar?',
        tituloDaRenda: 'Renda do mês',
        gasto: pct => `${pct}% gasto`,
        livre: pct => `${pct}% livre`,
        gastoDeRenda: (gasto, renda) => `${gasto} de ${renda}`,
        semRenda: 'Cadastre uma renda no app para ver quanto dela já foi gasto.',
        cartoes: 'Cartões',
        semParcelas: 'sem parcelas',
        paga: 'fatura paga',
        faltaPagar: (valor, dia) => `falta pagar ${valor} · vence dia ${dia}`,
        dadosAntigos: data => `Dados antigos (${data}). Abra o app Prumo.`,
        dataDesconhecida: 'data desconhecida',
        atualizadoEm: data => `Atualizado em ${data}`,
        novoGasto: 'Adicionar gasto',
        abrir: 'Abrir Prumo',
        semDados: 'Abra o app Prumo para gerar os dados.',
        erroAoAbrir: 'Não foi possível abrir o app.',
    },
    en: {
        sobraDe: (mes, valor) => `Left over in ${mes}: ${valor}`,
        acumulado: valor => `Accumulated: ${valor}`,
        porDia: valor => `${valor}/day`,
        livrePorDia: (valor, dias) => `You can spend ${valor} a day (${dias} days left)`,
        atrasado: valor => `Overdue receivable: ${valor}`,
        orcamentoTitulo: nome => `${nome} budget`,
        orcamentoLegenda: pct => `${pct}% of this month’s limit`,
        vencimentos: 'Upcoming due dates',
        vence: (nome, valor, dias) => `${nome}: ${valor} ${dias < 0 ? `was due ${-dias} ${-dias === 1 ? 'day' : 'days'} ago` : dias === 0 ? 'due today' : dias === 1 ? 'due tomorrow' : `due in ${dias} days`}`,
        possoComprar: 'Can I afford it?',
        tituloDaRenda: 'Income this month',
        gasto: pct => `${pct}% spent`,
        livre: pct => `${pct}% free`,
        gastoDeRenda: (gasto, renda) => `${gasto} of ${renda}`,
        semRenda: 'Add an income in the app to see how much of it is spent.',
        cartoes: 'Cards',
        semParcelas: 'no installments',
        paga: 'statement paid',
        faltaPagar: (valor, dia) => `${valor} left to pay · due on day ${dia}`,
        dadosAntigos: data => `Old data (${data}). Open the Prumo app.`,
        dataDesconhecida: 'unknown date',
        atualizadoEm: data => `Updated ${data}`,
        novoGasto: 'Add expense',
        abrir: 'Open Prumo',
        semDados: 'Open the Prumo app to generate the data.',
        erroAoAbrir: 'Could not open the app.',
    },
};

function orcamentoDoMenu(orcamento, T, R) {
    if (!orcamento || !(orcamento.limiteCentavos > 0)) return null;
    return {
        titulo: T.orcamentoTitulo(orcamento.nome),
        texto: `${R(orcamento.gastoCentavos)} / ${R(orcamento.limiteCentavos)}`,
        percentual: Math.min(orcamento.percentual, 100),
        nivel: nivelDoOrcamento(orcamento.percentual),
        legenda: T.orcamentoLegenda(orcamento.percentual),
    };
}

export const textosDoMenu = idioma => TEXTOS[idioma];

/**
 * Transforma o conteúdo de painel.json no que aparece no painel e no menu.
 * Devolve `null` quando o arquivo não existe ou não tem o formato esperado.
 */
export function montarTextos(painel, configuracao = CONFIGURACAO_PADRAO, agora = new Date()) {
    if (!painel || typeof painel.sobraCentavos !== 'number' || typeof painel.mes !== 'string') return null;

    const {idioma, valor, percentual: modo} = configuracao;
    const T = TEXTOS[idioma];
    const R = centavos => reais(centavos, idioma);

    const atualizado = new Date(painel.atualizadoEm);
    const desatualizado = Number.isNaN(atualizado.getTime()) || agora.getTime() - atualizado.getTime() > DOIS_DIAS_EM_MS;

    // O percentual mostrado segue a escolha: quanto já foi gasto ou quanto ainda está livre.
    const gastoPercentual = percentualGasto(painel);
    const livrePercentual = gastoPercentual === null ? null : Math.max(0, 100 - gastoPercentual);
    const percentual = gastoPercentual === null ? null : modo === 'restante' ? livrePercentual : gastoPercentual;

    const renda = gastoPercentual === null ? null : {
        titulo: T.tituloDaRenda,
        texto: modo === 'restante' ? T.livre(livrePercentual) : T.gasto(gastoPercentual),
        percentual: Math.min(percentual, 100),
        nivel: nivelDoGasto(gastoPercentual),
        legenda: T.gastoDeRenda(R(painel.gastosCentavos), R(painel.rendasCentavos)),
    };

    const linhas = [
        T.sobraDe(nomeDoMes(painel.mes, idioma), R(painel.sobraCentavos)),
        T.acumulado(R(painel.acumuladoCentavos)),
    ];
    if (typeof painel.livrePorDiaCentavos === 'number') linhas.push(T.livrePorDia(R(painel.livrePorDiaCentavos), painel.diasRestantes));
    if (painel.recebiveisAtrasadosCentavos > 0) linhas.push(T.atrasado(R(painel.recebiveisAtrasadosCentavos)));

    const cartoes = (painel.cartoes ?? []).map(c => {
        const semFatura = c.faturaCentavos === 0;
        const paga = !semFatura && c.pendenteCentavos === 0;
        return {
            titulo: c.nome,
            texto: R(c.faturaCentavos),
            // A barra do cartão mostra a parte da fatura que já foi paga.
            percentual: semFatura ? null : Math.round((c.faturaCentavos - c.pendenteCentavos) / c.faturaCentavos * 100),
            legenda: semFatura ? T.semParcelas : paga ? T.paga : T.faltaPagar(R(c.pendenteCentavos), c.diaVencimento),
        };
    });

    const textoDoValor = {
        sobra: R(painel.sobraCentavos),
        acumulado: R(painel.acumuladoCentavos),
        faturas: R(painel.faturasCentavos ?? 0),
        gasto_do_salario: percentual === null ? '—' : `${percentual}%`,
        livre_por_dia: typeof painel.livrePorDiaCentavos === 'number' ? T.porDia(R(painel.livrePorDiaCentavos)) : '—',
    };

    return {
        rotulo: textoDoValor[valor],
        percentual,
        nivel: gastoPercentual === null ? null : nivelDoGasto(gastoPercentual),
        negativo: valor === 'sobra' ? painel.sobraCentavos < 0 : valor === 'acumulado' && painel.acumuladoCentavos < 0,
        renda,
        corDoTexto: configuracao.corNoTexto && gastoPercentual !== null ? nivelDoGasto(gastoPercentual) : null,
        orcamento: orcamentoDoMenu(painel.orcamentoMaisApertado, T, R),
        vencimentos: proximosVencimentos(painel.cartoes, agora).map(c => T.vence(c.nome, R(c.pendenteCentavos), c.dias)),
        linhas,
        cartoes,
        rodape: desatualizado
            ? T.dadosAntigos(Number.isNaN(atualizado.getTime()) ? T.dataDesconhecida : atualizado.toLocaleDateString(LOCALES[idioma]))
            : T.atualizadoEm(atualizado.toLocaleString(LOCALES[idioma], {dateStyle: 'short', timeStyle: 'short'})),
        menu: T,
    };
}

const PREFERENCIAS = {
    pt: {
        pagina: 'Prumo',
        painel: 'Painel',
        painelDescricao: 'O que aparece na barra superior. As mudanças valem na hora.',
        exibicao: 'Como mostrar', exibicaoSub: 'Texto, barra de progresso ou os dois',
        texto: 'Texto', barra: 'Barra', ambos: 'Texto e barra',
        valor: 'O que mostrar no texto', valorSub: 'A barra sempre mostra quanto da renda do mês já foi gasto',
        sobra: 'Sobra do mês', acumulado: 'Acumulado', faturas: 'Faturas do mês', gasto_do_salario: '% da renda', livre_por_dia: 'Quanto posso gastar por dia',
        percentual: 'Percentual da renda', percentualSub: 'Mostrar quanto já foi gasto ou quanto ainda está livre',
        gasto: 'Gasto', restante: 'Livre',
        mostrarIcone: 'Mostrar o logo', mostrarIconeSub: 'O logo do Prumo ao lado do valor',
        monocromatico: 'Preto e branco', monocromaticoSub: 'Logo monocromático e sem cores no painel e no menu',
        prontos: 'Estilos prontos', aplicar: 'Aplicar',
        prontoBarra: 'Logo, barra e %', prontoBarraSub: 'Quanto da renda do mês já foi gasto, em barra e em percentual',
        prontoValor: 'Só o valor', prontoValorSub: 'A sobra do mês, sem barra e sem logo',
        corNoTexto: 'Texto colorido', corNoTextoSub: 'Verde, laranja ou vermelho conforme a parte da renda já gasta',
        menu: 'Menu', adicaoRapida: 'Atalho “Adicionar gasto”', adicaoRapidaSub: 'Abre o app direto no cadastro rápido',
        geral: 'Geral', idioma: 'Idioma', idiomaSub: 'Segue o idioma escolhido no app, e pode ser mudado aqui',
        sobre: 'Sobre', creditos: 'Criado por Luis Filippe', creditosSub: 'Os dados vêm do app Prumo; a extensão só lê.',
    },
    en: {
        pagina: 'Prumo',
        painel: 'Panel',
        painelDescricao: 'What shows in the top bar. Changes apply right away.',
        exibicao: 'How to show', exibicaoSub: 'Text, progress bar or both',
        texto: 'Text', barra: 'Bar', ambos: 'Text and bar',
        valor: 'What to show in the text', valorSub: 'The bar always shows how much of this month’s income is spent',
        sobra: 'Left over this month', acumulado: 'Accumulated', faturas: 'This month’s statements', gasto_do_salario: '% of income', livre_por_dia: 'How much I can spend a day',
        percentual: 'Income percentage', percentualSub: 'Show how much is spent or how much is still free',
        gasto: 'Spent', restante: 'Free',
        mostrarIcone: 'Show the logo', mostrarIconeSub: 'The Prumo logo next to the value',
        monocromatico: 'Black and white', monocromaticoSub: 'Monochrome logo and no colors in the panel and menu',
        prontos: 'Ready-made styles', aplicar: 'Apply',
        prontoBarra: 'Logo, bar and %', prontoBarraSub: 'How much of this month’s income is spent, as a bar and a percentage',
        prontoValor: 'Value only', prontoValorSub: 'This month’s leftover, with no bar and no logo',
        corNoTexto: 'Coloured text', corNoTextoSub: 'Green, orange or red depending on how much of the income is spent',
        menu: 'Menu', adicaoRapida: '“Add expense” shortcut', adicaoRapidaSub: 'Opens the app right on quick entry',
        geral: 'General', idioma: 'Language', idiomaSub: 'Follows the language chosen in the app, and can be changed here',
        sobre: 'About', creditos: 'Created by Luis Filippe', creditosSub: 'The data comes from the Prumo app; the extension only reads.',
    },
};

export const textosDasPreferencias = idioma => PREFERENCIAS[idioma];
