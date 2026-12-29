import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CONFIGURACAO_PADRAO, lerConfiguracao, montarTextos, nomeDoMes, percentualGasto, reais} from '../financas@app-financias/formato.js';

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

test('monta rótulo, linhas e cartões', () => {
    const textos = montarTextos(painel, CONFIGURACAO_PADRAO, doisMinutosDepois);
    assert.equal(textos.rotulo, 'R$ 2.712,60');
    assert.equal(textos.negativo, false);
    assert.deepEqual(textos.linhas, ['Sobra de dez/2026: R$ 2.712,60', 'Acumulado: R$ 3.912,60', 'Gasto do salário: 47% (R$ 2.124,89 de R$ 4.500,00)']);
    assert.deepEqual(textos.cartoes, [
        'Cartão Roxo: R$ 374,99 (falta pagar R$ 374,99, vence dia 10)',
        'Cartão Azul: R$ 210,00 (paga)',
        'Cartão Vazio: R$ 0,00 (sem parcelas)',
    ]);
    assert.match(textos.rodape, /^Atualizado em /);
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
    const com = mostrar => montarTextos(painel, {...CONFIGURACAO_PADRAO, mostrar}, doisMinutosDepois);
    assert.equal(com('sobra').rotulo, 'R$ 2.712,60');
    assert.equal(com('acumulado').rotulo, 'R$ 3.912,60');
    assert.equal(com('faturas').rotulo, 'R$ 584,99');
    assert.equal(com('gasto_do_salario').rotulo, '47%');
    assert.equal(com('gasto_do_salario').percentual, 47);
});

test('sem renda cadastrada não há percentual', () => {
    const semRenda = {...painel, rendasCentavos: 0};
    assert.equal(percentualGasto(semRenda), null);
    assert.equal(montarTextos(semRenda, {...CONFIGURACAO_PADRAO, mostrar: 'gasto_do_salario'}, doisMinutosDepois).rotulo, '—');
});

test('em inglês, textos e valores seguem o idioma', () => {
    const textos = montarTextos(painel, {...CONFIGURACAO_PADRAO, idioma: 'en'}, doisMinutosDepois);
    assert.equal(textos.rotulo, 'R$2,712.60');
    assert.equal(textos.linhas[0], 'Left over in Dec/2026: R$2,712.60');
    assert.equal(textos.cartoes[1], 'Cartão Azul: R$210.00 (paid)');
    assert.equal(textos.menu.novoGasto, 'Add expense');
});

test('configuração inválida volta ao padrão, campo a campo', () => {
    assert.deepEqual(lerConfiguracao(null), CONFIGURACAO_PADRAO);
    assert.deepEqual(lerConfiguracao({estilo: 'barra', mostrar: 'xyz', monocromatico: 'sim', idioma: 'en'}), {...CONFIGURACAO_PADRAO, estilo: 'barra', idioma: 'en'});
    assert.equal(lerConfiguracao({monocromatico: true, adicaoRapida: false}).adicaoRapida, false);
});
