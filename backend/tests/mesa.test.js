// [FEITO] tests/mesa.test.js - testa o FLUXO do jogo (services/mesaService.js)
// com banco e baralho falsos. Rodar: cd backend && node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { MesaService, ErroMesa } from '../services/mesaService.js';
import { BaralhoFalso, criarBanco, esperar } from './fakes.js';

const ANA = { id: 1, nome: 'Ana' };
const BETO = { id: 2, nome: 'Beto' };
const SALA = 1;

// cfg de teste: sem esperas visiveis e com tempos longos (os testes de tempo usam cfg proprio)
const CFG = { saldoMinimo: 10, apostaMinima: 10, tempoApostaMs: 60000, tempoVezMs: 60000, pausaResultadoMs: 60000, atrasoDealerMs: 0 };

function montar({ jogadores = [ANA, BETO], cartas, cfg = {} } = {}) {
    const banco = criarBanco(jogadores.map(j => ({ ...j, saldo: j.saldo ?? 1000 })), SALA);
    const deck = new BaralhoFalso(cartas);
    const eventos = [];
    const mesa = new MesaService({
        repos: banco.repos, deck, cfg: { ...CFG, ...cfg }, dormir: async () => { },
        emitir: (salaId, evento, dados) => eventos.push({ salaId, evento, dados: structuredClone(dados) })
    });
    const estado = () => mesa.estadoDa(SALA);
    return { banco, deck, mesa, eventos, estado };
}
const assento = (estado, id) => estado.assentos.find(a => a.usuarioId === id);

test('fluxo completo: baralho novo por rodada, apostas, turnos, dealer e pagamentos', async () => {
    // Ana: K+9 = 19 (para) | Beto: 5+6 = 11 (pede K = 21) | Dealer: 10 + 10 = 20 (nao compra)
    const { banco, mesa, estado, deck } = montar({ cartas: ['KS', '9H', '5S', '6H', '0C', '0D', 'KH'] });

    await mesa.conectar(SALA, ANA);
    assert.equal(estado().fase, 'apostando', 'com o 1o jogador na mesa o jogo ja comeca');
    assert.equal(deck.baralhosCriados, 1, 'um baralho novo para a rodada');
    assert.equal(banco.rodadas[0].baralho, 'BARALHO1', 'rod_codigobaralho gravado');

    await mesa.conectar(SALA, BETO);
    await mesa.apostar(SALA, ANA.id, 50);
    assert.equal(estado().fase, 'apostando', 'ainda falta o Beto apostar');
    await mesa.apostar(SALA, BETO.id, 100);

    // cartas distribuidas: 2 por jogador visiveis + dealer com 1 oculta
    assert.equal(estado().fase, 'jogando');
    assert.deepEqual(deck.compras, [6], 'uma unica compra de 6 cartas (2+2+2)');
    assert.equal(assento(estado(), ANA.id).cartas.length, 2);
    assert.equal(assento(estado(), ANA.id).pontos, 19);
    assert.equal(estado().dealer.cartas.length, 2);
    assert.deepEqual(estado().dealer.cartas[1], { oculta: true }, 'carta do dealer oculta');
    assert.equal(estado().vez, ANA.id, 'Ana joga primeiro (menor ordem)');

    // ordem dos turnos: Beto nao pode jogar na vez da Ana
    await assert.rejects(() => mesa.pedir(SALA, BETO.id), (e) => e instanceof ErroMesa && /sua vez/.test(e.message));
    await assert.rejects(() => mesa.parar(SALA, BETO.id), ErroMesa);

    await mesa.parar(SALA, ANA.id);
    assert.equal(estado().vez, BETO.id);
    await mesa.pedir(SALA, BETO.id);       // 5+6+K = 21 -> para sozinho e o dealer joga

    assert.equal(estado().fase, 'resultado');
    assert.equal(estado().dealer.cartas.every(c => !c.oculta), true, 'dealer revelou a carta');
    assert.equal(estado().dealer.pontos, 20);
    assert.equal(assento(estado(), ANA.id).resultado, 'perdeu');
    assert.equal(assento(estado(), BETO.id).resultado, 'ganhou');

    // saldos: Ana 1000-50 = 950 | Beto 1000+100 = 1100 (apostou 100, recebe 200 no total)
    assert.equal(banco.saldoDe(ANA.id), 950);
    assert.equal(banco.saldoDe(BETO.id), 1100);
    assert.equal(assento(estado(), ANA.id).saldo, 950);

    // banco: turnos com status, e dealer com par_id null (tb_turno e tb_carta)
    const rod = banco.rodadas[0];
    assert.equal(rod.fim, true, 'rod_dtfim preenchido');
    assert.equal(banco.turnosDe(rod.id, ANA.id)[0].status, 'Perdeu');
    assert.equal(banco.turnosDe(rod.id, BETO.id)[0].status, 'Ganhou');
    assert.equal(banco.turnosDe(rod.id, BETO.id)[0].soma, 21);
    const turnoDealer = banco.turnosDe(rod.id, null);
    assert.equal(turnoDealer.length, 1);
    assert.equal(turnoDealer[0].parId, null);
    assert.equal(turnoDealer[0].status, 'Perdeu', 'dealer perdeu pois alguem venceu');
    const cartasDealer = banco.cartas.filter(c => c.parId === null);
    assert.equal(cartasDealer.length, 2);
    assert.equal(cartasDealer.every(c => c.visivel === 'S'), true, 'carta oculta virou S ao ser revelada');
    assert.equal(banco.apostas.length, 2);
});

test('a carta oculta do dealer nunca vai no que e enviado aos jogadores', async () => {
    // a oculta e a 6D (so existe uma): nao pode aparecer em nenhum evento enquanto estiver virada
    const { mesa, eventos, estado } = montar({ cartas: ['KS', '9H', '5S', '2H', '0C', '6D', '0D'] });
    await mesa.conectar(SALA, ANA);
    await mesa.conectar(SALA, BETO);
    await mesa.apostar(SALA, ANA.id, 10);
    await mesa.apostar(SALA, BETO.id, 10);
    assert.equal(estado().fase, 'jogando');
    const durante = eventos.filter(e => e.dados.fase === 'jogando');
    assert.ok(durante.length > 0);
    for (const e of durante) {
        assert.equal(JSON.stringify(e.dados).includes('6D'), false, 'a carta oculta vazou no estado');
    }
    assert.equal(estado().dealer.pontos, 10, 'pontos do dealer contam so a carta visivel');
});

test('blackjack natural paga 3:2 e dealer que estoura paga 1:1 a quem nao estourou', async () => {
    // Ana: A+K natural | Beto: 10+10 = 20 (para) | Dealer: 10 + 6 = 16 -> compra 7 = 23 (estoura)
    const { banco, mesa, estado } = montar({ cartas: ['AS', 'KH', '0S', '0H', '0C', '6D', '7S'] });
    await mesa.conectar(SALA, ANA);
    await mesa.conectar(SALA, BETO);
    await mesa.apostar(SALA, ANA.id, 50);
    await mesa.apostar(SALA, BETO.id, 40);

    assert.equal(assento(estado(), ANA.id).status, 'blackjack');
    assert.equal(estado().vez, BETO.id, 'quem fez blackjack nao precisa jogar');
    await mesa.parar(SALA, BETO.id);

    assert.equal(estado().fase, 'resultado');
    assert.equal(estado().dealer.pontos, 23);
    assert.equal(banco.saldoDe(ANA.id), 1075, 'aposta 50 -> recebe 125 no total (+75)');
    assert.equal(banco.saldoDe(BETO.id), 1040, 'aposta 40 -> recebe 80 no total (+40)');
    const rod = banco.rodadas[0];
    assert.equal(banco.turnosDe(rod.id, null)[0].status, 'Estourou');
});

test('estouro perde mesmo se o dealer estourar depois; empate devolve a aposta', async () => {
    // Ana: 10+8 = 18 (para) | Beto: 10+6 = 16 (pede 10 = 26, estoura) | Dealer: 10+8 = 18 (para)
    const { banco, mesa, estado } = montar({ cartas: ['0S', '8H', '0D', '6H', '0C', '8D', '0H'] });
    await mesa.conectar(SALA, ANA);
    await mesa.conectar(SALA, BETO);
    await mesa.apostar(SALA, ANA.id, 50);
    await mesa.apostar(SALA, BETO.id, 50);
    await mesa.parar(SALA, ANA.id);
    await mesa.pedir(SALA, BETO.id);
    assert.equal(assento(estado(), BETO.id).status, 'estourou');
    assert.equal(estado().fase, 'resultado');
    assert.equal(assento(estado(), ANA.id).resultado, 'empatou');
    assert.equal(banco.saldoDe(ANA.id), 1000, 'empate: sem ganho nem perda');
    assert.equal(banco.saldoDe(BETO.id), 950);
    assert.equal(banco.turnosDe(banco.rodadas[0].id, ANA.id)[0].status, 'Empatou');
    assert.equal(banco.turnosDe(banco.rodadas[0].id, BETO.id)[0].status, 'Estourou');
});

test('dealer compra ate 17 mesmo quando todos estouram', async () => {
    // ---- dealer compra: 10+5 = 15 -> 2 = 17 (para)
    let t = montar({ jogadores: [ANA], cartas: ['0S', '8H', '0C', '5D', '2H', '9S'] });
    await t.mesa.conectar(SALA, ANA);
    await t.mesa.apostar(SALA, ANA.id, 20);
    await t.mesa.parar(SALA, ANA.id);        // Ana 18 x dealer 17
    assert.equal(t.estado().dealer.pontos, 17);
    assert.equal(t.estado().dealer.cartas.length, 3);
    assert.equal(t.banco.saldoDe(ANA.id), 1020);
    assert.equal(t.deck.fila.length, 1, 'parou de comprar no 17');

    // ---- todos estouram: dealer ainda segue a regra de 16/17
    t = montar({ jogadores: [ANA], cartas: ['0S', '6H', '0C', '6D', 'KH', '5S'] });
    await t.mesa.conectar(SALA, ANA);
    await t.mesa.apostar(SALA, ANA.id, 20);
    await t.mesa.pedir(SALA, ANA.id);        // 16 + K = 26
    assert.equal(t.estado().fase, 'resultado');
    assert.equal(t.estado().dealer.cartas.length, 3, 'dealer compra com 16');
    assert.equal(t.estado().dealer.pontos, 21);
    assert.equal(t.banco.saldoDe(ANA.id), 980);
});

test('saldo 10 ou menos nao joga; aposta invalida e recusada', async () => {
    const CARLOS = { id: 3, nome: 'Carlos', saldo: 10 };
    const { mesa, estado } = montar({ jogadores: [ANA, CARLOS], cartas: ['0S', '8H', '0C', '8D'] });
    await mesa.conectar(SALA, ANA);
    await mesa.conectar(SALA, CARLOS);
    assert.equal(assento(estado(), CARLOS.id).elegivel, false);
    await assert.rejects(() => mesa.apostar(SALA, CARLOS.id, 10), /maior que 10/);
    await assert.rejects(() => mesa.apostar(SALA, ANA.id, 5), /minima/);
    await assert.rejects(() => mesa.apostar(SALA, ANA.id, 5000), /insuficiente/);
    await assert.rejects(() => mesa.apostar(SALA, ANA.id, 12.5), /minima/);
    await mesa.apostar(SALA, ANA.id, 10);
    // so a Ana era elegivel: a rodada comeca sem esperar o Carlos
    assert.equal(estado().fase, 'jogando');
});

test('jogador que entra com o jogo em andamento so joga na proxima rodada', async () => {
    const DUDA = { id: 4, nome: 'Duda' };
    const { banco, mesa, estado } = montar({
        cfg: { pausaResultadoMs: 40 },
        cartas: ['0S', '8H', '0C', '8D', /* rodada 2 */ '0S', '7H', '9S', '5C', '0D', '9H', '0H', '6S']
    });
    await mesa.conectar(SALA, ANA);
    await mesa.apostar(SALA, ANA.id, 50);        // sozinha: cartas distribuidas
    assert.equal(estado().fase, 'jogando');

    // Duda entra na sala (REST) e abre a mesa no meio da rodada
    banco.adicionarJogador(DUDA);
    await mesa.aoMudarParticipantes(SALA);
    await mesa.conectar(SALA, DUDA);
    assert.equal(assento(estado(), DUDA.id).naRodada, false);
    await assert.rejects(() => mesa.apostar(SALA, DUDA.id, 10), /nao e hora de apostar/);
    await assert.rejects(() => mesa.pedir(SALA, DUDA.id), /nao esta nesta rodada/);

    await mesa.parar(SALA, ANA.id);              // termina a rodada 1
    assert.equal(estado().fase, 'resultado');
    // passa a pausa do resultado e a rodada 2 abre para os dois
    await esperar(() => estado().fase === 'apostando');
    assert.equal(estado().rodada, 2);
    assert.equal(banco.rodadas.length, 2, 'cada rodada tem seu proprio registro/baralho');
    await mesa.apostar(SALA, DUDA.id, 10);       // agora a Duda pode
    assert.equal(assento(estado(), DUDA.id).aposta, 10);
});

test('tempo da vez: quem nao joga para automaticamente', async () => {
    const { mesa, estado } = montar({ cfg: { tempoVezMs: 40 }, cartas: ['0S', '8H', '5S', '6H', '0C', '8D', '0D'] });
    await mesa.conectar(SALA, ANA);
    await mesa.conectar(SALA, BETO);
    await mesa.apostar(SALA, ANA.id, 10);
    await mesa.apostar(SALA, BETO.id, 10);
    assert.equal(estado().vez, ANA.id);
    await esperar(() => estado().vez === BETO.id);        // Ana nao fez nada: parou sozinha
    assert.equal(assento(estado(), ANA.id).status, 'parou');
    await esperar(() => estado().fase === 'resultado');   // Beto tambem nao fez nada
    assert.equal(assento(estado(), BETO.id).status, 'parou');
});

test('tempo das apostas: quem nao aposta fica de fora da rodada', async () => {
    const { mesa, estado } = montar({ cfg: { tempoApostaMs: 40 }, cartas: ['0S', '8H', '0C', '8D'] });
    await mesa.conectar(SALA, ANA);
    await mesa.conectar(SALA, BETO);
    await mesa.apostar(SALA, ANA.id, 10);
    assert.equal(estado().fase, 'apostando');
    await esperar(() => estado().fase === 'jogando');
    assert.equal(assento(estado(), BETO.id).naRodada, false);
    assert.equal(assento(estado(), ANA.id).naRodada, true);
});

test('sair da sala: antes das cartas cancela a aposta; no meio da rodada o jogador para', async () => {
    // --- antes das cartas
    let t = montar({ cartas: ['0S', '8H', '0C', '8D'] });
    await t.mesa.conectar(SALA, ANA);
    await t.mesa.conectar(SALA, BETO);
    await t.mesa.apostar(SALA, ANA.id, 30);
    assert.equal(t.banco.apostas.length, 1);
    t.banco.sairDaSala(ANA.id);
    await t.mesa.aoSair(SALA, ANA.id);
    assert.equal(t.banco.apostas.length, 0, 'aposta cancelada (excluida do banco)');
    assert.equal(t.estado().assentos.some(a => a.usuarioId === ANA.id), false);
    assert.equal(t.estado().fase, 'apostando');

    // --- no meio da rodada
    t = montar({ cartas: ['0S', '8H', '5S', '5H', '0C', '8D'] });
    await t.mesa.conectar(SALA, ANA);
    await t.mesa.conectar(SALA, BETO);
    await t.mesa.apostar(SALA, ANA.id, 30);
    await t.mesa.apostar(SALA, BETO.id, 30);
    assert.equal(t.estado().vez, ANA.id);
    t.banco.sairDaSala(ANA.id);
    await t.mesa.aoSair(SALA, ANA.id);
    assert.equal(t.estado().vez, BETO.id, 'a vez passou para o proximo');
    await t.mesa.parar(SALA, BETO.id);
    assert.equal(t.estado().fase, 'resultado');
    // Ana saiu mas a aposta dela valeu: 18 x 18 = empate, saldo intacto
    assert.equal(t.banco.saldoDe(ANA.id), 1000);
    assert.equal(t.banco.saldoDe(BETO.id), 970, 'Beto 10 x 18: perdeu 30');
});

test('fechar todas as abas nao cancela uma aposta ja distribuida', async () => {
    const { banco, mesa, estado } = montar({ cartas: ['0S', '7H', '0C', '8D'] });
    await mesa.conectar(SALA, ANA);
    await mesa.apostar(SALA, ANA.id, 100);
    assert.equal(estado().fase, 'jogando');
    await mesa.desconectar(SALA, ANA.id);
    assert.equal(estado().fase, 'resultado');
    assert.equal(banco.rodadas[0].fim, true, 'rodada fechada');
    assert.equal(banco.saldoDe(ANA.id), 900, '17 contra 18 perde mesmo fechando a aba');
});

test('quem entra na sala durante as apostas espera a proxima rodada', async () => {
    const { banco, mesa, estado } = montar({ jogadores: [ANA], cartas: [] });
    await mesa.conectar(SALA, ANA);
    banco.adicionarJogador(BETO);
    await mesa.conectar(SALA, BETO);
    assert.equal(estado().fase, 'apostando');
    await assert.rejects(() => mesa.apostar(SALA, BETO.id, 50), /Aguarde a proxima/);
    assert.equal(banco.apostas.length, 0);
});

test('quem nao e participante da sala nao entra na mesa', async () => {
    const { mesa } = montar({ cartas: [] });
    await assert.rejects(() => mesa.conectar(SALA, { id: 99, nome: 'Intruso' }), /nao e participante/);
    await assert.rejects(() => mesa.conectar(555, ANA), /Sala nao encontrada/);

    // agir antes de abrir a mesa (mesa nova, ninguem conectou ainda)
    const outra = montar({ cartas: [] }).mesa;
    await assert.rejects(() => outra.apostar(SALA, ANA.id, 10), /Abra a mesa/);
    await assert.rejects(() => outra.pedir(SALA, ANA.id), /Abra a mesa/);
});

test('Deck API fora do ar: a mesa tenta de novo e se recupera', async () => {
    const { deck, mesa, estado } = montar({ cartas: ['0S', '8H', '0C', '8D'] });
    deck.falhar = true;
    await mesa.conectar(SALA, ANA);
    assert.equal(estado().fase, 'aguardando', 'sem baralho nao ha rodada');
    deck.falhar = false;     // internet voltou; a tentativa automatica ocorre em 3s (nao esperamos aqui)
    await mesa.desconectar(SALA, ANA.id);
    await mesa.conectar(SALA, ANA);
    assert.equal(estado().fase, 'apostando');
});

test('acoes de participante desconectado sao recusadas', async () => {
    const { mesa, banco, estado } = montar({ cartas: ['0S', '6H', '0C', '8D', '5S', '6D'] });
    await mesa.conectar(SALA, ANA);
    await mesa.conectar(SALA, BETO);
    await mesa.desconectar(SALA, BETO.id);
    await assert.rejects(() => mesa.apostar(SALA, BETO.id, 10), /nao esta nesta sala/);
    assert.equal(banco.apostas.length, 0);
    assert.equal(estado().fase, 'apostando');
});

test('entrada e saida REST passam pela fila da mesa', async () => {
    const { mesa } = montar({ cartas: ['0S', '6H', '0C', '8D'] });
    const ordem = [];
    await Promise.all([
        mesa.aoMudarParticipantes(SALA, async () => {
            ordem.push(1);
            await new Promise(r => setTimeout(r, 10));
            ordem.push(2);
            return true;
        }),
        mesa.aoSair(SALA, ANA.id, async () => {
            ordem.push(3);
            return false;
        })
    ]);
    assert.deepEqual(ordem, [1, 2, 3]);
});

test('falha na compra de carta cancela a rodada sem alterar saldo', async () => {
    const { mesa, banco, deck, estado } = montar({ jogadores: [ANA], cartas: ['0S', '6H', '0C', '8D'] });
    await mesa.conectar(SALA, ANA);
    await mesa.apostar(SALA, ANA.id, 50);
    deck.falhar = true;
    await assert.rejects(() => mesa.pedir(SALA, ANA.id), /rodada foi cancelada/);
    assert.equal(estado().fase, 'aguardando');
    assert.equal(banco.saldoDe(ANA.id), 1000);
    assert.equal(banco.rodadas[0].fim, true);
});


test('quem sai e volta durante as apostas aguarda a rodada seguinte', async () => {
    const { mesa, banco } = montar({ cartas: ['0S', '6H', '0C', '8D'] });
    await mesa.conectar(SALA, ANA);
    await mesa.conectar(SALA, BETO);
    banco.sairDaSala(ANA.id);
    await mesa.aoSair(SALA, ANA.id);
    for (const p of banco.part.values()) {
        if (p.usuarioId === ANA.id) p.ativo = true;
    }
    await mesa.aoMudarParticipantes(SALA);
    await mesa.conectar(SALA, ANA);
    await assert.rejects(() => mesa.apostar(SALA, ANA.id, 10), /Aguarde a proxima/);
});

test('rodada vazia avanca quando so resta quem chegou depois', async () => {
    const { mesa, banco, estado } = montar({ jogadores: [ANA], cartas: ['0S', '6H', '0C', '8D'], cfg: { tempoApostaMs: 40 } });
    await mesa.conectar(SALA, ANA);
    banco.adicionarJogador(BETO);
    await mesa.aoMudarParticipantes(SALA);
    await mesa.conectar(SALA, BETO);
    banco.sairDaSala(ANA.id);
    await mesa.aoSair(SALA, ANA.id);
    await esperar(() => estado().rodada === 2 && estado().fase === 'apostando');
    await mesa.apostar(SALA, BETO.id, 10);
    assert.equal(assento(estado(), BETO.id).naRodada, true);
});

test('estouro informa a perda antes do dealer e liquida o saldo uma vez', async () => {
    const { mesa, banco, estado } = montar({ cartas: ['0S', '6H', '0C', '8D', '0H', '7S', 'KH'] });
    await mesa.conectar(SALA, ANA);
    await mesa.conectar(SALA, BETO);
    await mesa.apostar(SALA, ANA.id, 50);
    await mesa.apostar(SALA, BETO.id, 50);
    await mesa.pedir(SALA, ANA.id);
    assert.equal(assento(estado(), ANA.id).resultado, 'estourou');
    assert.equal(assento(estado(), ANA.id).variacao, -50);
    assert.equal(estado().vez, BETO.id);
    assert.equal(banco.saldoDe(ANA.id), 950, 'perda e descontada imediatamente');
    assert.equal(assento(estado(), ANA.id).saldo, 950);
    await mesa.parar(SALA, BETO.id);
    assert.equal(banco.saldoDe(ANA.id), 950);
});


test('falha no baralho depois do estouro conserva apenas a perda ja liquidada', async () => {
    const { mesa, banco, deck, estado } = montar({ cartas: ['0S', '6H', '0C', '8D', '0H', '7S', 'KH'] });
    await mesa.conectar(SALA, ANA);
    await mesa.conectar(SALA, BETO);
    await mesa.apostar(SALA, ANA.id, 50);
    await mesa.apostar(SALA, BETO.id, 50);
    await mesa.pedir(SALA, ANA.id);
    deck.falhar = true;
    await assert.rejects(() => mesa.pedir(SALA, BETO.id), /rodada foi cancelada/);
    assert.equal(banco.saldoDe(ANA.id), 950);
    assert.equal(banco.saldoDe(BETO.id), 1000);
    assert.equal(estado().fase, 'aguardando');
});


test('acao atrasada de outra rodada nao altera a mesa', async () => {
    const { mesa, banco, estado } = montar({ jogadores: [ANA], cartas: ['0S', '6H', '0C', '8D'] });
    await mesa.conectar(SALA, ANA);
    const rodada = estado().rodada;
    await assert.rejects(() => mesa.apostar(SALA, ANA.id, 10, rodada - 1), /rodada mudou/);
    assert.equal(banco.apostas.length, 0);
    await mesa.apostar(SALA, ANA.id, 10, rodada);
    await assert.rejects(() => mesa.pedir(SALA, ANA.id, rodada - 1), /rodada mudou/);
    await assert.rejects(() => mesa.parar(SALA, ANA.id, rodada + 1), /rodada mudou/);
    assert.equal(estado().vez, ANA.id);
    await mesa.parar(SALA, ANA.id, rodada);
    assert.equal(estado().fase, 'resultado');
    assert.equal(banco.saldoDe(ANA.id), 990);
});
