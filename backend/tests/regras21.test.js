// [FEITO] tests/regras21.test.js - testa as REGRAS do 21 (utils/regras21.js).
// Rodar: cd backend && node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { somar, estourou, ehBlackjack, dealerDeveComprar, resolverJogador, statusDoTurno } from '../utils/regras21.js';
import { carta } from './fakes.js';

const mao = (...codigos) => codigos.map(carta);

test('valores das cartas: numericas, figuras valem 10, As vale 11 ou 1', () => {
    assert.equal(somar(mao('2S', '9H')), 11);
    assert.equal(somar(mao('KS', 'QH')), 20);
    assert.equal(somar(mao('0S', 'JD')), 20);
    assert.equal(somar(mao('AS', '6H')), 17);          // As como 11
    assert.equal(somar(mao('AS', '6H', '9D')), 16);    // As vira 1 para nao estourar
    assert.equal(somar(mao('AS', 'AH')), 12);          // um As 11 + outro 1
    assert.equal(somar(mao('AS', 'AH', 'AD', 'AC')), 14);
    assert.equal(somar(mao('AS', 'KH', '5D')), 16);
});

test('estouro e blackjack natural', () => {
    assert.equal(estourou(mao('KS', 'QH', '2D')), true);
    assert.equal(estourou(mao('KS', 'QH')), false);
    assert.equal(ehBlackjack(mao('AS', 'KH')), true);
    assert.equal(ehBlackjack(mao('AS', '0H')), true);
    assert.equal(ehBlackjack(mao('7S', '7H', '7D')), false);     // 21 com 3 cartas nao e natural
    assert.equal(ehBlackjack(mao('KS', 'QH')), false);
});

test('dealer compra com 16 ou menos e para com 17 ou mais (inclusive 17 "soft")', () => {
    assert.equal(dealerDeveComprar(mao('0S', '6H')), true);     // 16
    assert.equal(dealerDeveComprar(mao('0S', '7H')), false);    // 17
    assert.equal(dealerDeveComprar(mao('AS', '6H')), false);    // 17 com As = para
    assert.equal(dealerDeveComprar(mao('AS', '5H')), true);     // 16
});

test('pagamentos: vitoria 1:1 (50 -> recebe 100)', () => {
    const r = resolverJogador(mao('KS', '9H'), mao('0C', '8D'), 50);   // 19 x 18
    assert.deepEqual(r, { resultado: 'ganhou', pagamento: 100 });
});

test('pagamentos: blackjack natural 3:2 (50 -> recebe 125)', () => {
    const r = resolverJogador(mao('AS', 'KH'), mao('0C', '8D'), 50);
    assert.deepEqual(r, { resultado: 'blackjack', pagamento: 125 });
});

test('pagamentos: empate devolve a aposta', () => {
    const r = resolverJogador(mao('0S', '8H'), mao('0C', '8D'), 50);
    assert.deepEqual(r, { resultado: 'empatou', pagamento: 50 });
});

test('pagamentos: menos pontos que o dealer perde', () => {
    const r = resolverJogador(mao('0S', '7H'), mao('0C', '8D'), 50);
    assert.deepEqual(r, { resultado: 'perdeu', pagamento: 0 });
});

test('jogador que estoura perde MESMO que o dealer estoure depois', () => {
    const r = resolverJogador(mao('0S', '6H', '0D'), mao('0C', '6D', 'KH'), 50);   // 26 x 26
    assert.deepEqual(r, { resultado: 'estourou', pagamento: 0 });
});

test('dealer estoura: quem nao estourou vence', () => {
    const r = resolverJogador(mao('0S', '2H'), mao('0C', '6D', 'KH'), 40);         // 12 x 26
    assert.deepEqual(r, { resultado: 'ganhou', pagamento: 80 });
});

test('blackjack natural contra dealer que estourou continua pagando 3:2', () => {
    const r = resolverJogador(mao('AS', 'KH'), mao('0C', '6D', 'KH'), 50);
    assert.deepEqual(r, { resultado: 'blackjack', pagamento: 125 });
});

test('blackjack natural x dealer com 21 (mesma pontuacao) e empate', () => {
    const r = resolverJogador(mao('AS', 'KH'), mao('AC', 'QD'), 50);
    assert.deepEqual(r, { resultado: 'empatou', pagamento: 50 });
});

test('status gravado no tb_turno', () => {
    assert.equal(statusDoTurno('estourou'), 'Estourou');
    assert.equal(statusDoTurno('ganhou'), 'Ganhou');
    assert.equal(statusDoTurno('blackjack'), 'Ganhou');
    assert.equal(statusDoTurno('empatou'), 'Empatou');
    assert.equal(statusDoTurno('perdeu'), 'Perdeu');
});
