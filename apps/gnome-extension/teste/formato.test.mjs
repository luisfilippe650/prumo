import assert from 'node:assert/strict';
import {test} from 'node:test';
import {aplicarMudancas, CONFIGURACAO_PADRAO, lerConfiguracao, PREDEFINICOES, montarTextos, nomeDoMes, nivelDoGasto, nivelDoOrcamento, percentualGasto, proximosVencimentos, reais} from '../financas@app-financias/formato.js';

const painel = {
    atualizadoEm: '2026-12-15T12:00:00.000Z',
    mes: '2026-12',
    sobraCentavos: 271260,
    acumuladoCentavos: 391260,
    recebiveisAtrasadosCentavos: 0,
    rendasCentavos: 450000,
    faturasCentavos: 58499,
    gastosCentavos: 212489,
    cartoes: [
        {nome: 'Cartão Roxo', diaVencimento: 10, faturaCentavos: 37499, pendenteCentavos: 37499},
        {nome: 'Cartão Azul', diaVencimento: 20, faturaCentavos: 21000, pendenteCentavos: 0},
        {nome: 'Cartão Vazio', diaVencimento: 5, faturaCentavos: 0, pendenteCentavos: 0},
    ],
};
const doisMinutosDepois = new Date('2026-12-15T12:02:00.000Z');

test('formata reais e meses', () => {
    assert.equal(reais(271260), 'R$ 2.712,60');
    assert.equal(reais(-500), '-R$ 5,00');
    assert.equal(nomeDoMes('2026-12'), 'dez/2026');
});

test('monta rótulo, linhas, barra de renda e cartões', () => {
    const textos = montarTextos(painel, CONFIGURACAO_PADRAO, doisMinutosDepois);
    assert.equal(textos.rotulo, 'R$ 2.712,60');
    assert.equal(textos.negativo, false);
    assert.deepEqual(textos.linhas, ['Sobra de dez/2026: R$ 2.712,60', 'Acumulado: R$ 3.912,60']);
    assert.deepEqual(textos.renda, {
        titulo: 'Renda do mês', texto: '47% gasto', percentual: 47, nivel: 'baixo',
        legenda: 'R$ 2.124,89 de R$ 4.500,00',
    });
    assert.deepEqual(textos.cartoes.map(c => [c.titulo, c.texto, c.percentual, c.legenda]), [
        ['Cartão Roxo', 'R$ 374,99', 0, 'falta pagar R$ 374,99 · vence dia 10'],
        ['Cartão Azul', 'R$ 210,00', 100, 'fatura paga'],
        ['Cartão Vazio', 'R$ 0,00', null, 'sem parcelas'],
    ]);
    assert.match(textos.rodape, /^Atualizado em /);
});

test('a cor da barra sobe conforme a renda vai sendo gasta', () => {
    assert.deepEqual([0, 59, 60, 79, 80, 89, 90, 140].map(nivelDoGasto),
        ['baixo', 'baixo', 'medio', 'medio', 'alto', 'alto', 'critico', 'critico']);
});

test('o percentual pode mostrar o que ainda está livre', () => {
    const textos = montarTextos(painel, {...CONFIGURACAO_PADRAO, percentual: 'restante', valor: 'gasto_do_salario'}, doisMinutosDepois);
    assert.equal(textos.rotulo, '53%');
    assert.equal(textos.renda.texto, '53% livre');
    assert.equal(textos.renda.percentual, 53);
    assert.equal(textos.renda.nivel, 'baixo'); // a cor segue o quanto foi gasto, não a opção escolhida
});

test('marca sobra negativa e mostra atrasados só quando existem', () => {
    const textos = montarTextos({...painel, sobraCentavos: -100, recebiveisAtrasadosCentavos: 5000}, CONFIGURACAO_PADRAO, doisMinutosDepois);
    assert.equal(textos.negativo, true);
    assert.ok(textos.linhas.includes('Atrasado a receber: R$ 50,00'));
});

test('avisa quando os dados têm mais de dois dias', () => {
    const textos = montarTextos(painel, CONFIGURACAO_PADRAO, new Date('2026-12-20T12:00:00.000Z'));
    assert.match(textos.rodape, /^Dados antigos/);
});

test('devolve null para arquivo ausente ou inválido', () => {
    assert.equal(montarTextos(null), null);
    assert.equal(montarTextos({mes: '2026-12'}), null);
    assert.equal(montarTextos('lixo'), null);
});

test('a configuração escolhe o que aparece no painel', () => {
    const com = valor => montarTextos(painel, {...CONFIGURACAO_PADRAO, valor}, doisMinutosDepois);
    assert.equal(com('sobra').rotulo, 'R$ 2.712,60');
    assert.equal(com('acumulado').rotulo, 'R$ 3.912,60');
    assert.equal(com('faturas').rotulo, 'R$ 584,99');
    assert.equal(com('gasto_do_salario').rotulo, '47%');
    assert.equal(com('gasto_do_salario').percentual, 47);
});

test('sem renda cadastrada não há percentual', () => {
    const semRenda = {...painel, rendasCentavos: 0};
    assert.equal(percentualGasto(semRenda), null);
    assert.equal(montarTextos(semRenda, {...CONFIGURACAO_PADRAO, valor: 'gasto_do_salario'}, doisMinutosDepois).rotulo, '—');
});

test('em inglês, textos e valores seguem o idioma', () => {
    const textos = montarTextos(painel, {...CONFIGURACAO_PADRAO, idioma: 'en'}, doisMinutosDepois);
    assert.equal(textos.rotulo, 'R$2,712.60');
    assert.equal(textos.linhas[0], 'Left over in Dec/2026: R$2,712.60');
    assert.equal(textos.cartoes[1].legenda, 'statement paid');
    assert.equal(textos.renda.texto, '47% spent');
    assert.equal(textos.menu.novoGasto, 'Add expense');
});

test('o estilo pronto "barra" liga logo, barra e percentual numa só escolha', () => {
    const config = aplicarMudancas(CONFIGURACAO_PADRAO, PREDEFINICOES.barra);
    assert.deepEqual([config.exibicao, config.valor, config.mostrarIcone], ['ambos', 'gasto_do_salario', true]);
    const textos = montarTextos(painel, config, doisMinutosDepois);
    assert.equal(textos.rotulo, '47%');
    assert.equal(textos.renda.percentual, 47);
    const soValor = aplicarMudancas(config, PREDEFINICOES.valor);
    assert.deepEqual([soValor.exibicao, soValor.valor, soValor.mostrarIcone], ['texto', 'sobra', false]);
});

test('configuração inválida volta ao padrão, campo a campo', () => {
    assert.deepEqual(lerConfiguracao(null), CONFIGURACAO_PADRAO);
    assert.deepEqual(lerConfiguracao({exibicao: 'barra', valor: 'xyz', monocromatico: 'sim', idioma: 'en'}), {...CONFIGURACAO_PADRAO, exibicao: 'barra', idioma: 'en'});
    assert.equal(lerConfiguracao({monocromatico: true, adicaoRapida: false}).adicaoRapida, false);
    assert.equal(lerConfiguracao({mostrarIcone: false}).mostrarIcone, false);
    assert.equal(lerConfiguracao({percentual: 'restante'}).percentual, 'restante');
});

test('mostra quanto dá para gastar por dia, e não quebra com um painel.json antigo', () => {
    const comDia = {...painel, livrePorDiaCentavos: 12345, diasRestantes: 7};
    const textos = montarTextos(comDia, {...CONFIGURACAO_PADRAO, valor: 'livre_por_dia'}, doisMinutosDepois);
    assert.equal(textos.rotulo, 'R$ 123,45/dia');
    assert.ok(textos.linhas.includes('Dá para gastar R$ 123,45 por dia (faltam 7 dias)'));
    assert.equal(montarTextos(painel, {...CONFIGURACAO_PADRAO, valor: 'livre_por_dia'}, doisMinutosDepois).rotulo, '—');
});

test('lista as faturas que vencem em até 7 dias e as já vencidas, da mais urgente para a mais distante', () => {
    const cartoes = [
        {nome: 'Longe', diaVencimento: 28, pendenteCentavos: 1000},
        {nome: 'Paga', diaVencimento: 16, pendenteCentavos: 0},
        {nome: 'Hoje', diaVencimento: 15, pendenteCentavos: 2500},
        {nome: 'Vencida', diaVencimento: 12, pendenteCentavos: 3000},
        {nome: 'Em breve', diaVencimento: 20, pendenteCentavos: 4000},
    ];
    assert.deepEqual(proximosVencimentos(cartoes, new Date(2026, 11, 15)).map(c => [c.nome, c.dias]),
        [['Vencida', -3], ['Hoje', 0], ['Em breve', 5]]);
    const textos = montarTextos({...painel, cartoes}, CONFIGURACAO_PADRAO, doisMinutosDepois);
    assert.equal(textos.vencimentos.length, 3);
    assert.match(textos.vencimentos[0], /^Vencida: R\$ 30,00 venceu há 3 dias$/);
    assert.match(textos.vencimentos[1], /vence hoje$/);
});

test('mostra o orçamento mais apertado, com a cor do nível', () => {
    assert.deepEqual([0, 79, 80, 99, 100, 130].map(nivelDoOrcamento), ['baixo', 'baixo', 'alto', 'alto', 'critico', 'critico']);
    const orcamentoMaisApertado = {nome: 'Lazer', gastoCentavos: 27000, limiteCentavos: 30000, percentual: 90};
    const textos = montarTextos({...painel, orcamentoMaisApertado}, CONFIGURACAO_PADRAO, doisMinutosDepois);
    assert.deepEqual(textos.orcamento, {titulo: 'Orçamento de Lazer', texto: 'R$ 270,00 / R$ 300,00', percentual: 90, nivel: 'alto', legenda: '90% do limite do mês'});
    assert.equal(montarTextos(painel, CONFIGURACAO_PADRAO, doisMinutosDepois).orcamento, null);
});

test('o texto colorido só vale quando a opção está ligada', () => {
    assert.equal(montarTextos(painel, CONFIGURACAO_PADRAO, doisMinutosDepois).corDoTexto, null);
    assert.equal(montarTextos(painel, {...CONFIGURACAO_PADRAO, corNoTexto: true}, doisMinutosDepois).corDoTexto, 'baixo');
});
