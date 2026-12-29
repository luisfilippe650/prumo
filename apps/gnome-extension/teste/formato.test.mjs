import assert from 'node:assert/strict';
import {test} from 'node:test';
import {montarTextos, nomeDoMes, reais} from '../financas@app-financias/formato.js';

const painel = {
    atualizadoEm: '2026-12-15T12:00:00.000Z',
    mes: '2026-12',
    sobraCentavos: 271260,
    acumuladoCentavos: 391260,
    recebiveisAtrasadosCentavos: 0,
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
    const textos = montarTextos(painel, doisMinutosDepois);
    assert.equal(textos.rotulo, 'R$ 2.712,60');
    assert.equal(textos.negativo, false);
    assert.deepEqual(textos.linhas, ['Sobra de dez/2026: R$ 2.712,60', 'Acumulado: R$ 3.912,60']);
    assert.deepEqual(textos.cartoes, [
        'Cartão Roxo: R$ 374,99 (falta pagar R$ 374,99, vence dia 10)',
        'Cartão Azul: R$ 210,00 (paga)',
        'Cartão Vazio: R$ 0,00 (sem parcelas)',
    ]);
    assert.match(textos.rodape, /^Atualizado em /);
});

test('marca sobra negativa e mostra atrasados só quando existem', () => {
    const textos = montarTextos({...painel, sobraCentavos: -100, recebiveisAtrasadosCentavos: 5000}, doisMinutosDepois);
    assert.equal(textos.negativo, true);
    assert.ok(textos.linhas.includes('Atrasado a receber: R$ 50,00'));
});

test('avisa quando os dados têm mais de dois dias', () => {
    const textos = montarTextos(painel, new Date('2026-12-20T12:00:00.000Z'));
    assert.match(textos.rodape, /^Dados antigos/);
});

test('devolve null para arquivo ausente ou inválido', () => {
    assert.equal(montarTextos(null), null);
    assert.equal(montarTextos({mes: '2026-12'}), null);
    assert.equal(montarTextos('lixo'), null);
});
