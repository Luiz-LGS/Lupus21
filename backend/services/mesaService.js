// =====================================================================
// [FEITO] services/mesaService.js  (arquivo novo)
//
// E o "motor" do jogo. Aqui estao as regras de FLUXO do 21:
//   aguardando -> apostando -> jogando -> dealer -> resultado -> (proxima rodada)
//
// Requisitos do enunciado que esta classe cumpre:
//  - "Quando algum participante entrar na sala o jogo sera iniciado"        -> conectar() / #tentarIniciar()
//  - "Toda rodada tem um novo baralho (rod_codigobaralho)"                  -> #abrirRodada() (Deck API)
//  - "Cada jogador faz sua aposta antes das cartas serem distribuidas"      -> apostar()
//  - "Apenas participantes com saldo MAIOR que 10 podem jogar"              -> #elegiveisOnline() / apostar()
//  - "Se entrar com jogo em andamento, so joga na proxima rodada"           -> so entra na rodada quem apostou na fase 'apostando'
//  - "Duas cartas visiveis por jogador; dealer com uma virada para baixo"   -> #fecharApostas()
//  - "Jogadores decidem em ordem, um por vez (Hit / Stand / estouro)"       -> pedir() / parar() / #proximaVez()
//  - "Dealer compra ate 17"                                                 -> #jogarDealer()
//  - "Resolucao e pagamentos (1:1, 3:2, empate, estouro)"                   -> #resolver() + utils/regras21.js
//  - "Dealer com par_id = null em tb_carta e tb_turno"                      -> #gravarCarta() / #turnoDealer
//
// Como funciona sem depender de nada externo:
//  - Banco, Deck API e envio de eventos entram pelo construtor (injecao de dependencia).
//    Assim os testes (tests/mesa.test.js) rodam com banco/baralho falsos, sem internet.
//  - O estado da mesa fica em MEMORIA (mapa de salas). O banco recebe tudo que acontece
//    (rodada, apostas, cartas, turnos e saldo), mas o fluxo "de quem e a vez" e em memoria.
//  - Todas as acoes de uma mesma sala passam por uma FILA (#serializar): dois jogadores
//    clicando ao mesmo tempo nunca executam em paralelo, entao nao ha corrida de dados.
// =====================================================================
import config from '../utils/config.js';
import { somar, ehBlackjack, dealerDeveComprar, resolverJogador, statusDoTurno } from '../utils/regras21.js';
import ApostaEntity from '../entities/apostaEntity.js';
import CartaEntity from '../entities/cartaEntity.js';
import ParticipanteEntity from '../entities/participanteEntity.js';
import RodadaEntity from '../entities/rodadaEntity.js';
import SalaEntity from '../entities/salaEntity.js';
import TurnoEntity from '../entities/turnoEntity.js';

// Erro "esperado" (mensagem para o jogador). Qualquer outro erro e tratado como falha interna.
export class ErroMesa extends Error { }

const dormirPadrao = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const porOrdem = (a, b) => a.ordem - b.ordem;
const arredondar = (n) => Math.round(n * 100) / 100;

export class MesaService {

    #repos;
    #deck;
    #cfg;
    #emitir;
    #agora;
    #dormir;
    #mesas = new Map();     // salaId -> mesa (estado em memoria)
    #criando = new Map();   // salaId -> Promise (evita criar a mesma mesa duas vezes ao mesmo tempo)

    // repos = { sala, participante, rodada, aposta, turno, carta }  (repositories/*.js)
    // deck  = DeckApi (utils/deckApi.js)
    // emitir(salaId, evento, dados) = envia para todos da sala (quem implementa e o sockets/socket.js)
    constructor({ repos, deck, cfg = config.jogo, emitir = () => { }, dormir = dormirPadrao, agora = () => Date.now() }) {
        this.#repos = repos;
        this.#deck = deck;
        this.#cfg = cfg;
        this.#emitir = emitir;
        this.#dormir = dormir;
        this.#agora = agora;
    }

    definirEmissor(emitir) {
        this.#emitir = emitir;
    }

    // =================================================================
    // API PUBLICA (chamada pelo WebSocket e pelos controllers REST)
    // =================================================================

    // Jogador abriu a mesa (evento "mesa:entrar"). Se a rodada ainda nao existe, o jogo comeca.
    async conectar(salaId, usuario) {
        const mesa = await this.#mesaDe(salaId);
        return this.#serializar(mesa, async () => {
            await this.#sincronizar(mesa);
            const assento = mesa.assentos.get(usuario.id);
            if (!assento) {
                throw new ErroMesa('Voce nao e participante desta sala.');
            }
            const conexoes = mesa.online.get(usuario.id) ?? 0;
            mesa.online.set(usuario.id, conexoes + 1);     // o mesmo usuario pode abrir 2 abas
            if (conexoes === 0) {
                this.#log(mesa, `${assento.nome} entrou na mesa.`);
            }
            // "Quando algum participante entrar na sala o jogo sera iniciado"
            if (!mesa.rodada) {
                await this.#tentarIniciar(mesa);
            }
            this.#transmitir(mesa);
            return this.#estado(mesa);
        });
    }

    // A conexao do jogador caiu / ele fechou a aba (evento "disconnect").
    async desconectar(salaId, usuarioId) {
        const mesa = this.#mesas.get(Number(salaId));
        if (!mesa) return;
        return this.#serializar(mesa, async () => {
            if (!mesa.online.has(usuarioId)) return;
            const restantes = mesa.online.get(usuarioId) - 1;
            if (restantes > 0) {
                mesa.online.set(usuarioId, restantes);
                return;
            }
            mesa.online.delete(usuarioId);
            const assento = mesa.assentos.get(usuarioId);
            if (assento) {
                this.#log(mesa, `${assento.nome} saiu da mesa.`);
            }
            if (mesa.online.size === 0) {
                await this.#comFalhaGrave(mesa, () => this.#abandonar(mesa));
                return;
            }
            this.#transmitir(mesa);
            // quem estava faltando apostar foi embora: se os demais ja apostaram, segue o jogo
            await this.#talvezFecharApostas(mesa);
            // (se era a vez dele, o cronometro da vez cuida de fazer "parar" sozinho)
        });
    }

    // Evento "mesa:apostar"
    async apostar(salaId, usuarioId, valor, numeroRodada = undefined) {
        const mesa = this.#mesaAtiva(salaId);
        return this.#serializar(mesa, async () => {
            this.#validarRodada(mesa, numeroRodada);
            const assento = mesa.assentos.get(usuarioId);
            if (!assento || !mesa.online.has(usuarioId)) {
                throw new ErroMesa('Voce nao esta nesta sala.');
            }
            if (mesa.fase !== 'apostando') {
                throw new ErroMesa('Agora nao e hora de apostar. Aguarde a proxima rodada.');
            }
            const rodada = mesa.rodada;
            if (!rodada.participantes.has(usuarioId)) {
                throw new ErroMesa('Voce entrou com a rodada em andamento. Aguarde a proxima.');
            }
            if (rodada.jogadores.has(usuarioId)) {
                throw new ErroMesa('Voce ja apostou nesta rodada.');
            }
            // "Apenas participantes com saldo maior que 10 podem jogar"
            if (!(assento.saldo > this.#cfg.saldoMinimo)) {
                throw new ErroMesa(`Seu saldo precisa ser maior que ${this.#cfg.saldoMinimo} para jogar.`);
            }
            if (!Number.isInteger(valor) || valor < this.#cfg.apostaMinima) {
                throw new ErroMesa(`A aposta minima e ${this.#cfg.apostaMinima}.`);
            }
            if (valor > assento.saldo) {
                throw new ErroMesa('Saldo insuficiente para essa aposta.');
            }

            const aposta = new ApostaEntity(0, valor, new ParticipanteEntity(assento.parId), new RodadaEntity(rodada.id));
            if (!await this.#repos.aposta.cadastrar(aposta)) {
                throw new Error('Nao foi possivel cadastrar a aposta.');
            }

            rodada.jogadores.set(usuarioId, {
                usuarioId, parId: assento.parId, nome: assento.nome, ordem: assento.ordem,
                aposta: valor, apostaId: aposta.id, cartas: [], status: 'aguardando',
                resultado: null, pagamento: null, variacao: null, turnoId: null
            });
            this.#log(mesa, `${assento.nome} apostou ${valor}.`);
            this.#transmitir(mesa);

            // todos os jogadores presentes ja apostaram? entao nao precisa esperar o tempo acabar
            await this.#talvezFecharApostas(mesa);
        });
    }

    // Evento "mesa:pedir"  (Hit)
    async pedir(salaId, usuarioId, numeroRodada = undefined) {
        const mesa = this.#mesaAtiva(salaId);
        return this.#serializar(mesa, () => this.#comFalhaGrave(mesa, async () => {
            this.#validarRodada(mesa, numeroRodada);
            const jogador = this.#validarVez(mesa, usuarioId);
            const rodada = mesa.rodada;

            // Uma compra com timeout pode ter consumido a carta na API.
            // Nao repetimos a compra no mesmo baralho: a falha cancela a rodada.
            const [nova] = await this.#deck.comprar(rodada.baralho, 1);

            jogador.cartas.push(await this.#gravarCarta(nova, jogador.cartas.length + 1, true,
                new ParticipanteEntity(jogador.parId), new RodadaEntity(rodada.id)));
            const soma = somar(jogador.cartas);

            if (soma > 21) {
                // "se a pontuacao ultrapassar 21 o jogador estoura e perde automaticamente a aposta"
                jogador.status = 'estourou';
                jogador.resultado = 'estourou';
                jogador.pagamento = 0;
                jogador.variacao = -jogador.aposta;
                if (!await this.#repos.rodada.registrarEstouro(rodada.id, jogador.turnoId, jogador.parId, soma, jogador.aposta)) {
                    throw new Error('Estouro ja registrado.');
                }
                const assento = mesa.assentos.get(usuarioId);
                assento.saldo = arredondar(assento.saldo - jogador.aposta);
                this.#log(mesa, `${jogador.nome} estourou com ${soma}!`);
                await this.#proximaVez(mesa);
            } else if (soma === 21) {
                // 21 nao tem mais o que pedir: para sozinho
                jogador.status = 'parou';
                await this.#salvarTurno(jogador, 'Jogando');
                this.#log(mesa, `${jogador.nome} fez 21 e parou.`);
                await this.#proximaVez(mesa);
            } else {
                await this.#salvarTurno(jogador, 'Jogando');
                this.#log(mesa, `${jogador.nome} pediu carta e foi para ${soma}.`);
                this.#armarPrazoVez(mesa);
                this.#transmitir(mesa);
            }
        }));
    }

    // Evento "mesa:parar"  (Stand)
    async parar(salaId, usuarioId, numeroRodada = undefined) {
        const mesa = this.#mesaAtiva(salaId);
        return this.#serializar(mesa, () => this.#comFalhaGrave(mesa, async () => {
            this.#validarRodada(mesa, numeroRodada);
            const jogador = this.#validarVez(mesa, usuarioId);
            jogador.status = 'parou';
            this.#log(mesa, `${jogador.nome} parou com ${somar(jogador.cartas)}.`);
            await this.#proximaVez(mesa);
        }));
    }

    // Chamado pelo controller REST depois que alguem ENTRA na sala (para a mesa mostrar o novo jogador)
    async aoMudarParticipantes(salaId, alterar = null) {
        const mesa = alterar ? await this.#mesaDe(salaId) : this.#mesas.get(Number(salaId));
        if (!mesa) return;
        return this.#serializar(mesa, async () => {
            const resultado = alterar ? await alterar() : undefined;
            await this.#sincronizar(mesa);
            this.#transmitir(mesa);
            return resultado;
        });
    }

    // Chamado pelo controller REST depois que alguem SAI da sala ("Sair da sala").
    //  - antes das cartas: a aposta dele e cancelada
    //  - no meio da rodada: ele "para" automaticamente; a aposta continua valendo
    async aoSair(salaId, usuarioId, alterar = null) {
        const mesa = alterar ? await this.#mesaDe(salaId) : this.#mesas.get(Number(salaId));
        if (!mesa) return;
        return this.#serializar(mesa, async () => {
            if (alterar && !await alterar()) return false;
            await this.#comFalhaGrave(mesa, async () => {
                const rodada = mesa.rodada;
                const jogador = rodada?.jogadores.get(usuarioId);
                const nome = mesa.assentos.get(usuarioId)?.nome ?? jogador?.nome;

                mesa.online.delete(usuarioId);
                await this.#sincronizar(mesa);
                if (nome) {
                    this.#log(mesa, `${nome} saiu da sala.`);
                }

                // Se sair e voltar, nao pode entrar na mesma rodada.
                rodada?.participantes.delete(usuarioId);

                if (rodada && jogador) {
                    if (mesa.fase === 'apostando') {
                        rodada.jogadores.delete(usuarioId);
                        await this.#repos.aposta.excluir(jogador.apostaId);
                    } else if (mesa.fase === 'jogando' && jogador.status === 'jogando') {
                        jogador.status = 'parou';
                        if (rodada.vez === usuarioId) {
                            await this.#proximaVez(mesa);
                        }
                    }
                }

                if (mesa.online.size === 0) {
                    await this.#abandonar(mesa);
                    this.#transmitir(mesa);
                    return;
                }
                this.#transmitir(mesa);
                await this.#talvezFecharApostas(mesa);
            });
            return true;
        });
    }

    // Foto atual da mesa (o que o frontend desenha)
    estadoDa(salaId) {
        const mesa = this.#mesas.get(Number(salaId));
        return mesa ? this.#estado(mesa) : null;
    }

    // =================================================================
    // INICIO DA RODADA E APOSTAS
    // =================================================================

    // Jogadores que estao com a mesa aberta e podem apostar (saldo > 10)
    #elegiveisOnline(mesa) {
        return [...mesa.assentos.values()].filter(a => mesa.online.has(a.usuarioId) && a.saldo > this.#cfg.saldoMinimo
            && (!mesa.rodada || mesa.rodada.participantes.has(a.usuarioId)));
    }

    async #tentarIniciar(mesa) {
        if (mesa.rodada) return;
        if (this.#elegiveisOnline(mesa).length === 0) {
            mesa.fase = 'aguardando';
            mesa.prazo = null;
            this.#logUnico(mesa, `Aguardando jogadores com saldo maior que ${this.#cfg.saldoMinimo}.`);
            return;
        }
        await this.#abrirRodada(mesa);
    }

    // Cria o baralho novo na Deck API e grava a rodada (com rod_codigobaralho) no banco.
    async #abrirRodada(mesa) {
        let baralho;
        try {
            baralho = await this.#deck.novoBaralho();
        } catch (erro) {
            console.error('[mesa] Deck API falhou ao criar baralho:', erro.message);
            this.#logUnico(mesa, 'Nao foi possivel criar o baralho. Tentando novamente...');
            this.#agendar(mesa, 3000, async () => {
                await this.#tentarIniciar(mesa);
                this.#transmitir(mesa);
            });
            return;
        }

        const entidade = new RodadaEntity(0, baralho, null, null, new SalaEntity(mesa.salaId));
        if (!await this.#repos.rodada.cadastrar(entidade)) {
            throw new Error('Nao foi possivel cadastrar a rodada.');
        }

        mesa.numero++;
        mesa.rodada = {
            id: entidade.id, numero: mesa.numero, baralho,
            participantes: new Set(mesa.assentos.keys()), // quem entrar depois espera a proxima rodada
            jogadores: new Map(),           // usuarioId -> dados do jogador NESTA rodada
            dealer: { cartas: [], turnoId: null },
            vez: null
        };
        mesa.fase = 'apostando';
        this.#log(mesa, `Rodada ${mesa.numero}: facam suas apostas!`);
        this.#armarPrazoApostas(mesa);
    }

    #armarPrazoApostas(mesa) {
        mesa.prazo = this.#agora() + this.#cfg.tempoApostaMs;
        this.#agendar(mesa, this.#cfg.tempoApostaMs, () => this.#fecharApostas(mesa));
    }

    async #talvezFecharApostas(mesa) {
        if (mesa.fase !== 'apostando') return;
        const elegiveis = this.#elegiveisOnline(mesa);
        const todosApostaram = elegiveis.every(a => mesa.rodada.jogadores.has(a.usuarioId));
        if (todosApostaram && mesa.rodada.jogadores.size > 0) {
            await this.#fecharApostas(mesa);
        }
    }

    // Fim da fase de apostas: distribui as cartas ("Distribuicao Inicial").
    async #fecharApostas(mesa) {
        this.#limparTimer(mesa);
        const rodada = mesa.rodada;
        const apostadores = [...rodada.jogadores.values()].sort(porOrdem);

        if (apostadores.length === 0) {
            if (this.#elegiveisOnline(mesa).length === 0) {
                // Encerra a rodada vazia; quem chegou depois pode jogar na proxima.
                await this.#abandonar(mesa);
                await this.#tentarIniciar(mesa);
                this.#transmitir(mesa);
                return;
            }
            this.#logUnico(mesa, 'Ninguem apostou ainda. Continuamos aguardando as apostas.');
            this.#armarPrazoApostas(mesa);
            this.#transmitir(mesa);
            return;
        }

        // UMA chamada a Deck API traz todas as cartas: 2 por jogador + 2 do dealer
        let cartas;
        try {
            cartas = await this.#deck.comprar(rodada.baralho, apostadores.length * 2 + 2);
        } catch (erro) {
            return this.#comFalhaGrave(mesa, async () => { throw erro; });
        }

        await this.#comFalhaGrave(mesa, async () => {
            const entRodada = new RodadaEntity(rodada.id);
            let i = 0;

            for (const jogador of apostadores) {
                const entPart = new ParticipanteEntity(jogador.parId);
                // "Cada jogador recebe duas cartas viradas para cima (visiveis)"
                jogador.cartas.push(await this.#gravarCarta(cartas[i++], 1, true, entPart, entRodada));
                jogador.cartas.push(await this.#gravarCarta(cartas[i++], 2, true, entPart, entRodada));

                const turno = new TurnoEntity(0, somar(jogador.cartas), 'Jogando', entPart, entRodada);
                if (!await this.#repos.turno.cadastrar(turno)) throw new Error('Nao foi possivel cadastrar o turno.');
                jogador.turnoId = turno.id;

                // Blackjack natural: ja esta "resolvido", nao precisa jogar
                jogador.status = ehBlackjack(jogador.cartas) ? 'blackjack' : 'jogando';
            }

            // "O dealer recebe duas cartas: uma virada para cima e outra virada para baixo (oculta)".
            // Participante null => par_id NULL no banco (representa o dealer).
            rodada.dealer.cartas.push(await this.#gravarCarta(cartas[i++], 1, true, null, entRodada));
            rodada.dealer.cartas.push(await this.#gravarCarta(cartas[i++], 2, false, null, entRodada));
            const turnoDealer = new TurnoEntity(0, somar(rodada.dealer.cartas), 'Jogando', null, entRodada);
            if (!await this.#repos.turno.cadastrar(turnoDealer)) throw new Error('Nao foi possivel cadastrar o turno do dealer.');
            rodada.dealer.turnoId = turnoDealer.id;

            mesa.fase = 'jogando';
            mesa.prazo = null;
            this.#log(mesa, 'Cartas distribuidas!');
            await this.#proximaVez(mesa);
        });
    }

    // =================================================================
    // TURNOS DOS JOGADORES
    // =================================================================

    // "Os jogadores decidem suas acoes em ordem, um por vez": passa a vez para o proximo
    // (menor par_ordem) que ainda esta jogando. Quando nao sobra ninguem, e a vez do dealer.
    async #proximaVez(mesa) {
        this.#limparTimer(mesa);
        const rodada = mesa.rodada;
        const proximo = [...rodada.jogadores.values()].filter(j => j.status === 'jogando').sort(porOrdem)[0];

        if (!proximo) {
            rodada.vez = null;
            mesa.prazo = null;
            await this.#turnoDealer(mesa);
            return;
        }
        rodada.vez = proximo.usuarioId;
        this.#armarPrazoVez(mesa);
        this.#transmitir(mesa);
    }

    // Se o jogador some, a mesa nao pode ficar parada: ao acabar o tempo ele "para".
    #armarPrazoVez(mesa) {
        const usuarioId = mesa.rodada.vez;
        mesa.prazo = this.#agora() + this.#cfg.tempoVezMs;
        this.#agendar(mesa, this.#cfg.tempoVezMs, () => this.#comFalhaGrave(mesa, async () => {
            const jogador = mesa.rodada?.jogadores.get(usuarioId);
            if (!jogador || mesa.rodada.vez !== usuarioId || jogador.status !== 'jogando') return;
            jogador.status = 'parou';
            this.#log(mesa, `${jogador.nome} demorou e parou automaticamente com ${somar(jogador.cartas)}.`);
            await this.#proximaVez(mesa);
        }));
    }

    // Uma acao atrasada nao pode ser aplicada a outra rodada.
    #validarRodada(mesa, numeroRodada) {
        if (numeroRodada !== undefined && (!mesa.rodada || numeroRodada !== mesa.rodada.numero)) {
            throw new ErroMesa('A rodada mudou. Aguarde a atualizacao da mesa.');
        }
    }

    #validarVez(mesa, usuarioId) {
        if (mesa.fase !== 'jogando' || !mesa.rodada) {
            throw new ErroMesa('Agora nao e hora de jogar.');
        }
        const jogador = mesa.rodada.jogadores.get(usuarioId);
        if (!jogador) {
            throw new ErroMesa('Voce nao esta nesta rodada. Aguarde a proxima.');
        }
        if (!mesa.assentos.has(usuarioId) || !mesa.online.has(usuarioId)) {
            throw new ErroMesa('Voce nao esta nesta sala.');
        }
        if (mesa.rodada.vez !== usuarioId) {
            throw new ErroMesa('Ainda nao e a sua vez.');
        }
        return jogador;
    }

    // =================================================================
    // TURNO DO DEALER E RESOLUCAO
    // =================================================================

    // "Apos todos os jogadores finalizarem, o dealer revela sua carta oculta"
    async #turnoDealer(mesa) {
        mesa.fase = 'dealer';
        const rodada = mesa.rodada;
        const oculta = rodada.dealer.cartas.find(c => !c.visivel);
        if (oculta) {
            await this.#repos.carta.revelar(oculta.id);
            oculta.visivel = true;
        }
        this.#log(mesa, `O dealer revelou a carta oculta: ${somar(rodada.dealer.cartas)} pontos.`);
        this.#transmitir(mesa);
        await this.#jogarDealer(mesa);
    }

    // Dealer sem poder de decisao: "pede carta com 16 ou menos e para com 17 ou mais".
    async #jogarDealer(mesa) {
        const rodada = mesa.rodada;
        // O enunciado obriga o dealer a comprar ate 17, mesmo se todos estouraram.
        while (dealerDeveComprar(rodada.dealer.cartas)) {
            await this.#dormir(this.#cfg.atrasoDealerMs);   // so para a animacao ficar legivel
            const [nova] = await this.#deck.comprar(rodada.baralho, 1);
            rodada.dealer.cartas.push(await this.#gravarCarta(nova, rodada.dealer.cartas.length + 1, true, null, new RodadaEntity(rodada.id)));
            await this.#repos.turno.atualizar(new TurnoEntity(rodada.dealer.turnoId, somar(rodada.dealer.cartas), 'Jogando', null, null));
            this.#log(mesa, `O dealer comprou uma carta e foi para ${somar(rodada.dealer.cartas)}.`);
            this.#transmitir(mesa);
        }
        await this.#resolver(mesa);
    }

    // Compara cada jogador com o dealer e paga (regras na utils/regras21.js).
    async #resolver(mesa) {
        const rodada = mesa.rodada;
        const dealer = rodada.dealer.cartas;
        const pontosDealer = somar(dealer);
        const pagamentos = [...rodada.jogadores.values()].sort(porOrdem).map(jogador => {
            const { resultado, pagamento } = resolverJogador(jogador.cartas, dealer, jogador.aposta);
            return { jogador, resultado, pagamento, variacao: arredondar(pagamento - jogador.aposta) };
        });
        const algumGanhou = pagamentos.some(p => p.resultado === 'ganhou' || p.resultado === 'blackjack');
        const todosEmpataram = pagamentos.every(p => p.resultado === 'empatou');
        const statusDealer = pontosDealer > 21 ? 'Estourou' : (algumGanhou ? 'Perdeu' : (todosEmpataram ? 'Empatou' : 'Ganhou'));
        await this.#repos.rodada.liquidar(rodada.id, pagamentos.map(p => ({
            parId: p.jogador.parId, turnoId: p.jogador.turnoId,
            variacao: p.variacao, soma: somar(p.jogador.cartas), status: statusDoTurno(p.resultado)
        })), rodada.dealer.turnoId, pontosDealer, statusDealer);

        for (const { jogador, resultado, pagamento, variacao } of pagamentos) {
            // O estouro ja foi debitado no Hit; os demais resultados sao liquidados aqui.
            //   ganhou: +aposta | blackjack: +1,5 x aposta | empatou: 0 | perdeu: -aposta
            const assento = mesa.assentos.get(jogador.usuarioId);
            if (assento && resultado !== 'estourou') {
                assento.saldo = arredondar(assento.saldo + variacao);
            }

            jogador.resultado = resultado;
            jogador.pagamento = pagamento;
            jogador.variacao = variacao;

            this.#log(mesa, this.#textoResultado(jogador));
        }

        mesa.fase = 'resultado';
        rodada.vez = null;
        mesa.prazo = this.#agora() + this.#cfg.pausaResultadoMs;
        this.#transmitir(mesa);
        this.#agendar(mesa, this.#cfg.pausaResultadoMs, () => this.#proximaRodada(mesa));
    }

    #textoResultado(j) {
        switch (j.resultado) {
            case 'blackjack': return `${j.nome} fez Blackjack! Ganhou ${j.variacao}.`;
            case 'ganhou': return `${j.nome} venceu o dealer! Ganhou ${j.variacao}.`;
            case 'empatou': return `${j.nome} empatou com o dealer. Aposta devolvida.`;
            case 'estourou': return `${j.nome} estourou e perdeu ${j.aposta}.`;
            default: return `${j.nome} perdeu ${j.aposta}.`;
        }
    }

    // Termina a pausa do resultado e comeca outra rodada (se houver gente apta).
    async #proximaRodada(mesa) {
        mesa.rodada = null;
        mesa.fase = 'aguardando';
        mesa.prazo = null;
        await this.#sincronizar(mesa);          // pega saldos do banco e quem entrou/saiu
        if (mesa.online.size > 0) {
            await this.#tentarIniciar(mesa);
        }
        this.#transmitir(mesa);
    }

    // =================================================================
    // INFRA: fila, timers, persistencia e estado
    // =================================================================

    // Fila por sala: cada acao so comeca quando a anterior terminou.
    #serializar(mesa, funcao) {
        const resultado = mesa.fila.then(funcao);
        mesa.fila = resultado.catch(() => { });     // um erro nao pode travar a fila
        return resultado;
    }

    // Um unico cronometro por sala (apostas, vez do jogador, pausa do resultado, tentativas).
    // "seq" invalida cronometros antigos que ja estavam esperando na fila.
    #agendar(mesa, ms, funcao) {
        this.#limparTimer(mesa);
        const seq = mesa.seq;
        const timer = setTimeout(() => {
            this.#serializar(mesa, async () => {
                if (mesa.seq !== seq) return;       // foi cancelado/substituido
                mesa.timer = null;
                await funcao();
            }).catch((erro) => console.error('[mesa] erro no cronometro:', erro));
        }, ms);
        timer.unref?.();     // nao impede o processo de encerrar
        mesa.timer = timer;
    }

    #limparTimer(mesa) {
        if (mesa.timer) clearTimeout(mesa.timer);
        mesa.timer = null;
        mesa.seq++;
    }

    // Se algo der muito errado (ex.: banco caiu), cancela a rodada para a mesa nao travar.
    async #comFalhaGrave(mesa, funcao) {
        try {
            return await funcao();
        } catch (erro) {
            if (erro instanceof ErroMesa) throw erro;
            console.error(`[mesa ${mesa.salaId}] falha grave:`, erro);
            this.#limparTimer(mesa);
            if (mesa.rodada) {
                try { await this.#repos.rodada.finalizar(mesa.rodada.id); } catch { /* ja estamos tratando um erro */ }
            }
            mesa.rodada = null;
            mesa.fase = 'aguardando';
            mesa.prazo = null;
            this.#log(mesa, 'Erro interno: a rodada foi cancelada.');
            this.#transmitir(mesa);
            if (mesa.online.size > 0) {
                this.#agendar(mesa, 4000, async () => {
                    await this.#sincronizar(mesa);
                    await this.#tentarIniciar(mesa);
                    this.#transmitir(mesa);
                });
            }
            throw new ErroMesa('Erro interno na mesa. A rodada foi cancelada.');
        }
    }

    // Ninguem na mesa: zera a rodada e para os cronometros (nenhum saldo foi mexido).
    async #abandonar(mesa) {
        this.#limparTimer(mesa);
        // Fechar a aba nao cancela uma aposta depois que as cartas foram distribuidas.
        if (mesa.fase === 'jogando') {
            for (const jogador of mesa.rodada.jogadores.values()) {
                if (jogador.status === 'jogando') jogador.status = 'parou';
            }
            await this.#proximaVez(mesa);
            return;
        }
        if (mesa.rodada) {
            try { await this.#repos.rodada.finalizar(mesa.rodada.id); } catch (erro) { console.error('[mesa] erro ao fechar rodada:', erro); }
        }
        mesa.rodada = null;
        mesa.fase = 'aguardando';
        mesa.prazo = null;
    }

    // Le do banco quem esta na sala agora (participantes ativos, com nome, ordem e saldo).
    async #sincronizar(mesa) {
        const ativos = await this.#repos.participante.listarAtivosDaSala(mesa.salaId);
        const assentos = new Map();
        for (const p of ativos) {
            assentos.set(p.usuario.id, {
                parId: p.id, usuarioId: p.usuario.id, nome: p.usuario.nome, ordem: p.ordem, saldo: Number(p.saldo)
            });
        }
        mesa.assentos = assentos;
    }

    async #gravarCarta(carta, ordem, visivel, participante, rodada) {
        const entidade = new CartaEntity(0, carta.codigo, carta.imagem, ordem, visivel ? 'S' : 'N',
            carta.valor, carta.naipe, participante, rodada);
        if (!await this.#repos.carta.cadastrar(entidade)) throw new Error('Nao foi possivel cadastrar a carta.');
        return { id: entidade.id, codigo: carta.codigo, imagem: carta.imagem, valor: carta.valor, naipe: carta.naipe, ordem, visivel };
    }

    async #salvarTurno(jogador, status) {
        await this.#repos.turno.atualizar(new TurnoEntity(jogador.turnoId, somar(jogador.cartas), status, null, null));
    }

    // Cria (uma unica vez) o estado em memoria da sala.
    async #mesaDe(salaId) {
        salaId = Number(salaId);
        if (!Number.isInteger(salaId) || salaId <= 0) {
            throw new ErroMesa('Sala invalida.');
        }
        const existente = this.#mesas.get(salaId);
        if (existente) return existente;

        if (!this.#criando.has(salaId)) {
            const criacao = (async () => {
                const sala = await this.#repos.sala.obterPorId(salaId);
                if (!sala) {
                    throw new ErroMesa('Sala nao encontrada.');
                }
                const mesa = {
                    salaId, nome: sala.nome, codigo: sala.codigo,
                    assentos: new Map(),     // usuarioId -> { parId, usuarioId, nome, ordem, saldo }
                    online: new Map(),       // usuarioId -> quantidade de conexoes abertas
                    rodada: null,
                    fase: 'aguardando',      // aguardando | apostando | jogando | dealer | resultado
                    numero: await this.#repos.rodada.contarDaSala(salaId),
                    timer: null, seq: 0, prazo: null,
                    fila: Promise.resolve(),
                    log: [], logId: 0
                };
                this.#mesas.set(salaId, mesa);
                return mesa;
            })().finally(() => this.#criando.delete(salaId));
            this.#criando.set(salaId, criacao);
        }
        return this.#criando.get(salaId);
    }

    #mesaAtiva(salaId) {
        const mesa = this.#mesas.get(Number(salaId));
        if (!mesa) {
            throw new ErroMesa('Abra a mesa da sala antes de jogar.');
        }
        return mesa;
    }

    // ---- mensagens e transmissao ----

    #log(mesa, texto) {
        mesa.log.push({ id: ++mesa.logId, texto });
        if (mesa.log.length > 25) mesa.log.shift();
    }

    // evita repetir a mesma mensagem varias vezes seguidas
    #logUnico(mesa, texto) {
        if (mesa.log.at(-1)?.texto !== texto) this.#log(mesa, texto);
    }

    // Envia a foto da mesa para todos os conectados na sala (evento "mesa:estado")
    #transmitir(mesa) {
        this.#emitir(mesa.salaId, 'mesa:estado', this.#estado(mesa));
    }

    // Monta a "foto" da mesa que vai para o navegador.
    // IMPORTANTE: a carta oculta do dealer NUNCA sai daqui com codigo/imagem, so { oculta: true }.
    // Assim ninguem consegue "espiar" a carta pelo DevTools.
    #estado(mesa) {
        const rodada = mesa.rodada;
        const verCarta = (c) => c.visivel
            ? { codigo: c.codigo, imagem: c.imagem, valor: c.valor, naipe: c.naipe }
            : { oculta: true };

        // quem esta sentado agora
        const sentados = [...mesa.assentos.values()].map(a => ({ ...a, saiu: false }));
        // quem saiu da sala no meio da rodada ainda aparece ate ela acabar
        if (rodada) {
            for (const j of rodada.jogadores.values()) {
                if (!mesa.assentos.has(j.usuarioId)) {
                    sentados.push({ usuarioId: j.usuarioId, nome: j.nome, ordem: j.ordem, saldo: null, saiu: true });
                }
            }
        }

        const assentos = sentados.sort(porOrdem).map(a => {
            const j = rodada?.jogadores.get(a.usuarioId);
            return {
                usuarioId: a.usuarioId,
                nome: a.nome,
                saldo: a.saldo,
                online: mesa.online.has(a.usuarioId),
                saiu: a.saiu,
                // pode jogar? (saldo maior que 10)
                elegivel: a.saldo !== null && a.saldo > this.#cfg.saldoMinimo,
                aguardaProxima: !!rodada && !rodada.participantes.has(a.usuarioId),
                naRodada: !!j,
                aposta: j?.aposta ?? 0,
                cartas: j ? j.cartas.map(verCarta) : [],
                pontos: j ? somar(j.cartas) : 0,
                status: j?.status ?? null,         // aguardando | jogando | parou | estourou | blackjack
                resultado: j?.resultado ?? null,   // ganhou | blackjack | empatou | perdeu | estourou
                variacao: j?.variacao ?? null
            };
        });

        const cartasDealer = rodada ? rodada.dealer.cartas : [];
        return {
            sala: { id: mesa.salaId, nome: mesa.nome, codigo: mesa.codigo },
            fase: mesa.fase,
            rodada: rodada ? rodada.numero : mesa.numero,
            vez: rodada?.vez ?? null,
            prazo: mesa.prazo,                      // horario (ms) em que o tempo da fase acaba
            // hora do servidor no momento do envio: o navegador calcula "faltam X segundos" por
            // (prazo - agora), sem depender do relogio do computador do jogador estar certo
            agora: this.#agora(),
            limites: { saldoMinimo: this.#cfg.saldoMinimo, apostaMinima: this.#cfg.apostaMinima },
            dealer: {
                cartas: cartasDealer.map(verCarta),
                pontos: somar(cartasDealer.filter(c => c.visivel))   // so conta as cartas viradas para cima
            },
            assentos,
            log: mesa.log.slice(-12)
        };
    }
}
