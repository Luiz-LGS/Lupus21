// =====================================================================
// [FEITO] utils/deckApi.js  (arquivo novo)
// Requisito: "Toda a parte do baralho deve ser feita com a Deck of Cards API
// (https://deckofcardsapi.com). Toda rodada tem um baralho novo (rod_codigobaralho)."
//
// Esta classe so conversa com a API. Ela NAO tem regra de jogo (isso fica em
// utils/regras21.js) e e injetada no MesaService, o que permite testar o jogo
// com um baralho falso, sem internet.
//
// Endpoints usados (os mesmos do enunciado):
//   novo baralho : GET /api/deck/new/shuffle/?deck_count=1
//   comprar carta: GET /api/deck/{codigoBaralho}/draw/?count=N
// =====================================================================

const BASE = 'https://deckofcardsapi.com/api/deck';

// A API devolve "ACE", "KING", "QUEEN", "JACK" ou "2".."10".
// Guardamos o valor numerico base: Ás = 11 (a regra de virar 1 fica em regras21.js).
function valorDaCarta(nome) {
    if (nome === 'ACE') return 11;
    if (nome === 'KING' || nome === 'QUEEN' || nome === 'JACK') return 10;
    return Number(nome);
}

// Converte a carta da API para o formato do nosso sistema (colunas da tb_carta):
//   car_codigo -> codigo, car_imagem -> imagem, car_valor -> valor, car_naipe -> naipe
export function normalizarCarta(c) {
    return {
        codigo: c.code,
        imagem: c.image,
        valor: valorDaCarta(c.value),
        naipe: c.suit,
        nome: c.value
    };
}

export default class DeckApi {

    async #chamar(url) {
        // timeout para uma API fora do ar nao travar a mesa
        const resposta = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (!resposta.ok) {
            throw new Error(`Deck API respondeu HTTP ${resposta.status}`);
        }
        const json = await resposta.json();
        if (!json.success) {
            throw new Error(`Deck API: ${json.error || 'resposta sem sucesso'}`);
        }
        return json;
    }

    // Cria um baralho novo e embaralhado. Retorna o deck_id (vai para rod_codigobaralho).
    async novoBaralho() {
        const json = await this.#chamar(`${BASE}/new/shuffle/?deck_count=1`);
        return json.deck_id;
    }

    // Compra "quantidade" cartas do baralho informado.
    async comprar(codigoBaralho, quantidade) {
        const json = await this.#chamar(`${BASE}/${encodeURIComponent(codigoBaralho)}/draw/?count=${quantidade}`);
        if (!Array.isArray(json.cards) || json.cards.length !== quantidade) {
            throw new Error('Deck API devolveu menos cartas do que o pedido.');
        }
        return json.cards.map(normalizarCarta);
    }
}
