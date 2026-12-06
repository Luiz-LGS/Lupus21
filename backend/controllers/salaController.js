import SalaEntity from "../entities/salaEntity.js";
import ParticipanteEntity from "../entities/participanteEntity.js";
import SalaRepository from "../repositories/salaRepository.js";
import ParticipanteRepository from "../repositories/participanteRepository.js";
import mesaService from "../services/mesaInstancia.js";
import config from "../utils/config.js";
import Database from "../utils/database.js";

// =====================================================================
// [FEITO] controllers/salaController.js (novo)
// Requisitos da area restrita:
//   - Criacao de uma nova sala de jogo            -> cadastrar()
//   - Exibir as salas do usuario                   -> listar()
//   - Entrar em uma sala atraves do codigo         -> entrar()
//   - Sair da sala                                 -> sair()
// [AULA] Mesmo formato do imovelController do professor: try/catch, status HTTP corretos
// (201, 400, 404, 500...) e repositories injetados no construtor.
// O usuario logado vem em req.usuario (colocado pelo AuthMiddleware).
// =====================================================================

function lerId(valor) {
    let id = Number(valor);
    return Number.isInteger(id) && id > 0 ? id : null;
}

export default class SalaController {

    #salaRepo;
    #partRepo;

    constructor() {
        this.#salaRepo = new SalaRepository();
        this.#partRepo = new ParticipanteRepository();
    }

    // Cria o participante da pessoa na sala: saldo inicial 1000 e ultima posicao na mesa.
    async #criarParticipante(sala, usuario, conexao = null) {
        let ordem = conexao ? 1 : await this.#partRepo.proximaOrdem(sala.id);
        // "Todos os participantes devem comecar o jogo com 1000"
        let participante = new ParticipanteEntity(0, null, null, ordem, config.jogo.saldoInicial, sala, usuario);
        if (!await this.#partRepo.cadastrar(participante, conexao)) {
            throw new Error("Erro ao inserir participante no banco de dados");
        }
    }

    // POST /sala  -> "Criacao de uma nova sala de jogo"
    async cadastrar(req, res) {
        try {
            let { nome } = req.body || {};
            if (typeof nome !== "string" || !nome.trim() || nome.trim().length > 60) {
                return res.status(400).json({ msg: "Informe o nome da sala (ate 60 caracteres)." });
            }

            let sala = new SalaEntity(0, nome.trim(), null, req.usuario);
            let banco = new Database();
            await banco.ExecutaTransacao(async (conexao) => {
                if (!await this.#salaRepo.cadastrar(sala, conexao)) {
                    throw new Error("Erro ao inserir sala no banco de dados");
                }

                // A sala e o primeiro participante sao gravados juntos.
                await this.#criarParticipante(sala, req.usuario, conexao);
            });
            return res.status(201).json(sala);
        }
        catch (ex) {
            console.error("Erro ao criar sala:", ex);
            return res.status(500).json({ msg: "Erro interno no servidor!" });
        }
    }

    // GET /sala  -> "Exibir as salas do usuario"
    async listar(req, res) {
        try {
            let lista = await this.#salaRepo.listarDoUsuario(req.usuario.id);
            // devolvemos 200 com lista vazia (e nao 204) para o frontend tratar sempre como array
            return res.status(200).json(lista);
        }
        catch (ex) {
            console.error("Erro ao listar salas:", ex);
            return res.status(500).json({ msg: "Erro interno no servidor!" });
        }
    }

    // GET /sala/:id  -> dados da sala + quem esta nela (so para quem participa)
    async obterPorId(req, res) {
        try {
            let id = lerId(req.params.id);
            if (!id) {
                return res.status(400).json({ msg: "Sala invalida!" });
            }
            let sala = await this.#salaRepo.obterPorId(id);
            if (!sala) {
                return res.status(404).json({ msg: "Sala nao encontrada!" });
            }
            if (!await this.#partRepo.obterAtivo(sala.id, req.usuario.id)) {
                return res.status(403).json({ msg: "Voce nao participa desta sala." });
            }
            let participantes = await this.#partRepo.listarAtivosDaSala(sala.id);
            return res.status(200).json({ ...sala.toJSON(), qtdParticipantes: participantes.length, maxJogadores: config.jogo.maxJogadores, participantes });
        }
        catch (ex) {
            console.error("Erro ao obter sala:", ex);
            return res.status(500).json({ msg: "Erro interno no servidor!" });
        }
    }

    // POST /sala/entrar  { codigo }  -> "Entrar em uma sala atraves do codigo"
    async entrar(req, res) {
        try {
            let { codigo } = req.body || {};
            if (typeof codigo !== "string" || !/^[1-9][0-9]{0,9}$/.test(codigo.trim()) || Number(codigo.trim()) > 2147483647) {
                return res.status(400).json({ msg: "Informe o codigo da sala." });
            }
            codigo = codigo.trim();

            let sala = await this.#salaRepo.obterPorCodigo(codigo);
            if (!sala) {
                return res.status(404).json({ msg: "Sala nao encontrada. Confira o codigo." });
            }

            // A mesma fila da mesa protege a entrada, a lotacao e a ordem.
            let entrou = await mesaService.aoMudarParticipantes(sala.id, async () => {
                if (await this.#partRepo.obterAtivo(sala.id, req.usuario.id)) {
                    return true;
                }

                if (await this.#partRepo.contarAtivos(sala.id) >= config.jogo.maxJogadores) {
                    return false;
                }

                // Quem volta para a sala mantem o saldo anterior.
                let anterior = await this.#partRepo.obterUltimo(sala.id, req.usuario.id);
                if (anterior) {
                    let ordem = await this.#partRepo.proximaOrdem(sala.id);
                    if (!await this.#partRepo.reativar(anterior.id, ordem)) {
                        throw new Error("Erro ao reativar participante");
                    }
                } else {
                    await this.#criarParticipante(sala, req.usuario);
                }
                return true;
            });

            if (!entrou) {
                return res.status(409).json({ msg: `A sala esta cheia (maximo de ${config.jogo.maxJogadores} jogadores).` });
            }
            return res.status(200).json(sala);
        }
        catch (ex) {
            console.error("Erro ao entrar na sala:", ex);
            return res.status(500).json({ msg: "Erro interno no servidor!" });
        }
    }

    // POST /sala/:id/sair  -> "Sair da sala"
    async sair(req, res) {
        try {
            let id = lerId(req.params.id);
            if (!id) {
                return res.status(400).json({ msg: "Sala invalida!" });
            }
            if (!await this.#salaRepo.obterPorId(id)) {
                return res.status(404).json({ msg: "Voce nao esta nessa sala." });
            }

            // A saida tambem passa pela fila da mesa, antes de outra jogada.
            let saiu = await mesaService.aoSair(id, req.usuario.id, async () => {
                let participante = await this.#partRepo.obterAtivo(id, req.usuario.id);
                if (!participante) {
                    return false;
                }
                return await this.#partRepo.registrarSaida(participante.id);
            });
            if (!saiu) {
                return res.status(404).json({ msg: "Voce nao esta nessa sala." });
            }

            return res.status(200).json({ msg: "Voce saiu da sala." });
        }
        catch (ex) {
            console.error("Erro ao sair da sala:", ex);
            return res.status(500).json({ msg: "Erro interno no servidor!" });
        }
    }
}
