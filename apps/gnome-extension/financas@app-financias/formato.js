// Funções puras (sem GNOME), para poderem ser testadas com o Node.

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DOIS_DIAS_EM_MS = 2 * 24 * 60 * 60 * 1000;

const formatadorDeReais = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});

export const reais = centavos => formatadorDeReais.format(centavos / 100).replace(/\u00a0/g, ' ');

/** "2026-12" vira "dez/2026". */
export function nomeDoMes(mes) {
    const [ano, numero] = mes.split('-');
    return `${MESES[Number(numero) - 1]}/${ano}`;
}

/**
 * Transforma o conteúdo de painel.json no que aparece no painel e no menu.
 * Devolve `null` quando o arquivo não existe ou não tem o formato esperado.
 */
export function montarTextos(painel, agora = new Date()) {
    if (!painel || typeof painel.sobraCentavos !== 'number' || typeof painel.mes !== 'string') return null;

    const atualizado = new Date(painel.atualizadoEm);
    const desatualizado = Number.isNaN(atualizado.getTime()) || agora.getTime() - atualizado.getTime() > DOIS_DIAS_EM_MS;

    const linhas = [
        `Sobra de ${nomeDoMes(painel.mes)}: ${reais(painel.sobraCentavos)}`,
        `Acumulado: ${reais(painel.acumuladoCentavos)}`,
    ];
    if (painel.recebiveisAtrasadosCentavos > 0) {
        linhas.push(`Atrasado a receber: ${reais(painel.recebiveisAtrasadosCentavos)}`);
    }

    const cartoes = (painel.cartoes ?? []).map(c => {
        const situacao = c.faturaCentavos === 0
            ? 'sem parcelas'
            : c.pendenteCentavos === 0
                ? 'paga'
                : `falta pagar ${reais(c.pendenteCentavos)}, vence dia ${c.diaVencimento}`;
        return `${c.nome}: ${reais(c.faturaCentavos)} (${situacao})`;
    });

    return {
        rotulo: reais(painel.sobraCentavos),
        negativo: painel.sobraCentavos < 0,
        linhas,
        cartoes,
        rodape: desatualizado
            ? `Dados antigos (${Number.isNaN(atualizado.getTime()) ? 'data desconhecida' : atualizado.toLocaleDateString('pt-BR')}). Abra o app Finanças.`
            : `Atualizado em ${atualizado.toLocaleString('pt-BR', {dateStyle: 'short', timeStyle: 'short'})}`,
    };
}
