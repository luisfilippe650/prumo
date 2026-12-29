// Funções puras (sem GNOME), para poderem ser testadas com o Node.

const DOIS_DIAS_EM_MS = 2 * 24 * 60 * 60 * 1000;

export const OPCOES = {
    idioma: ['pt', 'en'],
    estilo: ['texto', 'logo', 'logo_e_texto', 'barra'],
    mostrar: ['sobra', 'acumulado', 'faturas', 'gasto_do_salario'],
};

export const CONFIGURACAO_PADRAO = {
    idioma: 'pt',
    estilo: 'texto',
    mostrar: 'sobra',
    monocromatico: false,
    adicaoRapida: true,
};

/** Lê painel-config.json (escrito pelo app): o que for inválido volta ao padrão. */
export function lerConfiguracao(bruto) {
    const lido = bruto && typeof bruto === 'object' ? bruto : {};
    const configuracao = {...CONFIGURACAO_PADRAO};
    for (const campo of Object.keys(OPCOES)) {
        if (OPCOES[campo].includes(lido[campo])) configuracao[campo] = lido[campo];
    }
    if (typeof lido.monocromatico === 'boolean') configuracao.monocromatico = lido.monocromatico;
    if (typeof lido.adicaoRapida === 'boolean') configuracao.adicaoRapida = lido.adicaoRapida;
    return configuracao;
}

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

const TEXTOS = {
    pt: {
        sobraDe: (mes, valor) => `Sobra de ${mes}: ${valor}`,
        acumulado: valor => `Acumulado: ${valor}`,
        atrasado: valor => `Atrasado a receber: ${valor}`,
        gastoDoSalario: (pct, gasto, renda) => `Gasto do salário: ${pct}% (${gasto} de ${renda})`,
        cartoes: 'Cartões',
        semParcelas: 'sem parcelas',
        paga: 'paga',
        faltaPagar: (valor, dia) => `falta pagar ${valor}, vence dia ${dia}`,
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
        atrasado: valor => `Overdue receivable: ${valor}`,
        gastoDoSalario: (pct, gasto, renda) => `Income spent: ${pct}% (${gasto} of ${renda})`,
        cartoes: 'Cards',
        semParcelas: 'no installments',
        paga: 'paid',
        faltaPagar: (valor, dia) => `${valor} left to pay, due on day ${dia}`,
        dadosAntigos: data => `Old data (${data}). Open the Prumo app.`,
        dataDesconhecida: 'unknown date',
        atualizadoEm: data => `Updated ${data}`,
        novoGasto: 'Add expense',
        abrir: 'Open Prumo',
        semDados: 'Open the Prumo app to generate the data.',
        erroAoAbrir: 'Could not open the app.',
    },
};

export const textosDoMenu = idioma => TEXTOS[idioma];

/**
 * Transforma o conteúdo de painel.json no que aparece no painel e no menu.
 * Devolve `null` quando o arquivo não existe ou não tem o formato esperado.
 */
export function montarTextos(painel, configuracao = CONFIGURACAO_PADRAO, agora = new Date()) {
    if (!painel || typeof painel.sobraCentavos !== 'number' || typeof painel.mes !== 'string') return null;

    const {idioma, mostrar} = configuracao;
    const T = TEXTOS[idioma];
    const R = centavos => reais(centavos, idioma);

    const atualizado = new Date(painel.atualizadoEm);
    const desatualizado = Number.isNaN(atualizado.getTime()) || agora.getTime() - atualizado.getTime() > DOIS_DIAS_EM_MS;
    const percentual = percentualGasto(painel);

    const linhas = [
        T.sobraDe(nomeDoMes(painel.mes, idioma), R(painel.sobraCentavos)),
        T.acumulado(R(painel.acumuladoCentavos)),
    ];
    if (percentual !== null) linhas.push(T.gastoDoSalario(percentual, R(painel.gastosCentavos), R(painel.rendasCentavos)));
    if (painel.recebiveisAtrasadosCentavos > 0) linhas.push(T.atrasado(R(painel.recebiveisAtrasadosCentavos)));

    const cartoes = (painel.cartoes ?? []).map(c => {
        const situacao = c.faturaCentavos === 0
            ? T.semParcelas
            : c.pendenteCentavos === 0
                ? T.paga
                : T.faltaPagar(R(c.pendenteCentavos), c.diaVencimento);
        return `${c.nome}: ${R(c.faturaCentavos)} (${situacao})`;
    });

    const valores = {
        sobra: R(painel.sobraCentavos),
        acumulado: R(painel.acumuladoCentavos),
        faturas: R(painel.faturasCentavos ?? 0),
        gasto_do_salario: percentual === null ? '—' : `${percentual}%`,
    };

    return {
        rotulo: valores[mostrar],
        percentual,
        negativo: mostrar === 'sobra' ? painel.sobraCentavos < 0 : mostrar === 'acumulado' && painel.acumuladoCentavos < 0,
        linhas,
        cartoes,
        rodape: desatualizado
            ? T.dadosAntigos(Number.isNaN(atualizado.getTime()) ? T.dataDesconhecida : atualizado.toLocaleDateString(LOCALES[idioma]))
            : T.atualizadoEm(atualizado.toLocaleString(LOCALES[idioma], {dateStyle: 'short', timeStyle: 'short'})),
        menu: T,
    };
}
