import test from 'node:test';
import assert from 'node:assert/strict';
import DeckApi, { normalizarCarta } from '../utils/deckApi.js';
import { gerarHash, conferirSenha } from '../utils/senha.js';

test('senhas com salt individual e verificacao correta', async () => {
    const a = await gerarHash('teste123');
    const b = await gerarHash('teste123');
    assert.notEqual(a, b);
    assert.equal(await conferirSenha('teste123', a), true);
    assert.equal(await conferirSenha('errada', a), false);
    assert.equal(await conferirSenha('teste123', 'scrypt:invalido'), false);
    assert.equal(await conferirSenha('antiga', 'antiga'), true);
});

test('Deck API usa os endpoints do enunciado e normaliza cartas', async t => {
    const urls = [];
    t.mock.method(globalThis, 'fetch', async url => {
        urls.push(url);
        return {ok:true,json:async()=>urls.length===1?{success:true,deck_id:'abc'}:{success:true,cards:[{code:'AS',image:'https://deckofcardsapi.com/static/img/AS.png',value:'ACE',suit:'SPADES'}]}};
    });
    const deck = new DeckApi();
    assert.equal(await deck.novoBaralho(), 'abc');
    const cartas = await deck.comprar('abc',1);
    assert.equal(cartas[0].valor,11);
    assert.equal(normalizarCarta({value:'KING'}).valor,10);
    assert.equal(normalizarCarta({value:'6'}).valor,6);
    assert.deepEqual(urls,['https://deckofcardsapi.com/api/deck/new/shuffle/?deck_count=1','https://deckofcardsapi.com/api/deck/abc/draw/?count=1']);
});

test('Deck API rejeita erro HTTP e compra incompleta', async t => {
    const mock=t.mock.method(globalThis,'fetch',async()=>({ok:false,status:503}));
    const deck=new DeckApi();
    await assert.rejects(()=>deck.novoBaralho(),/503/);
    mock.mock.mockImplementation(async()=>({ok:true,json:async()=>({success:true,cards:[]})}));
    await assert.rejects(()=>deck.comprar('abc',1),/menos cartas/);
});


test('Deck API rejeita codigo de baralho e cartas invalidas', async t => {
    const mock = t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ success: true }) }));
    const deck = new DeckApi();
    await assert.rejects(() => deck.novoBaralho(), /codigo de baralho invalido/);
    mock.mock.mockImplementation(async () => ({ ok: true, json: async () => ({ success: true, cards: [{ code: 'AS', image: 'https://deckofcardsapi.com/static/img/AS.png', value: 'INVALIDO', suit: 'SPADES' }] }) }));
    await assert.rejects(() => deck.comprar('abc', 1), /cartas invalidas/);
});
