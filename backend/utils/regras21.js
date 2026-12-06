// =====================================================================
// [FEITO] utils/regras21.js  (arquivo novo)
// As REGRAS do 21 como funcoes puras (sem banco, sem internet, sem socket).
// Por serem puras, sao faceis de testar: veja tests/regras21.test.js.
//
// Cada carta aqui e um objeto com a propriedade "valor":
//   2..10 = valor da carta | Valete/Dama/Rei = 10 | Ás = 11 (pode virar 1)
// =====================================================================

// Soma uma mao. "Ás: vale 1 ou 11 pontos, conforme seja mais vantajoso":
// comecamos contando todo Ás como 11 e, enquanto passar de 21, trocamos um Ás por 1 (-10).
export function somar(cartas) {
    let total = 0;
    let ases = 0;
    for (const carta of cartas) {
        total += carta.valor;
        if (carta.valor === 11) ases++;
    }
    while (total > 21 && ases > 0) {
        total -= 10;
        ases--;
    }
    return total;
}

export function estourou(cartas) {
    return somar(cartas) > 21;
}

// "Blackjack natural: exatamente 21 pontos com as duas cartas iniciais (Ás + carta de valor 10)"
export function ehBlackjack(cartas) {
    return cartas.length === 2 && somar(cartas) === 21;
}

// Dealer: "deve pedir carta com 16 pontos ou menos e parar com 17 ou mais"
export function dealerDeveComprar(cartasDealer) {
    return somar(cartasDealer) <= 16;
}

// Resolucao e pagamento de UM jogador contra o dealer (secao 5 do enunciado).
// Retorna:
//   resultado: 'estourou' | 'perdeu' | 'empatou' | 'ganhou' | 'blackjack'
//   pagamento: TOTAL que o jogador recebe de volta (a aposta ja esta incluida)
//
//   estourou  -> 0                  (perde na hora, mesmo que o dealer estoure depois)
//   perdeu    -> 0
//   empatou   -> aposta             (push: recebe a aposta de volta)
//   ganhou    -> aposta * 2         (1:1  -> aposta 50 recebe 100 no total)
//   blackjack -> aposta * 2.5       (3:2  -> aposta 50 recebe 125 no total)
//
// O ganho/perda liquido no saldo e (pagamento - aposta).
export function resolverJogador(cartasJogador, cartasDealer, aposta) {
    const jogador = somar(cartasJogador);
    const dealer = somar(cartasDealer);

    if (jogador > 21) {
        return { resultado: 'estourou', pagamento: 0 };
    }

    // Venceu se o dealer estourou OU se tem mais pontos que o dealer.
    const venceu = dealer > 21 || jogador > dealer;
    if (venceu) {
        // O Blackjack natural so muda o VALOR pago (3:2); a decisao de quem venceu e a mesma.
        if (ehBlackjack(cartasJogador)) {
            return { resultado: 'blackjack', pagamento: aposta * 2.5 };
        }
        return { resultado: 'ganhou', pagamento: aposta * 2 };
    }

    if (jogador === dealer) {
        return { resultado: 'empatou', pagamento: aposta };
    }

    return { resultado: 'perdeu', pagamento: 0 };
}

// Traduz o resultado para o ENUM da coluna tb_turno.tur_status.
export function statusDoTurno(resultado) {
    switch (resultado) {
        case 'estourou': return 'Estourou';
        case 'ganhou':
        case 'blackjack': return 'Ganhou';
        case 'empatou': return 'Empatou';
        default: return 'Perdeu';
    }
}
