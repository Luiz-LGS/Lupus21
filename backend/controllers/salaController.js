import SalaEntity from "../entities/salaEntity.js";
import ParticipanteEntity from "../entities/participanteEntity.js";
import SalaRepository from "../repositories/salaRepository.js";
import ParticipanteRepository from "../repositories/participanteRepository.js";
import mesaService from "../services/mesaInstancia.js";
import config from "../utils/config.js";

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
    async #criarParticipante(sala, usuario) {
        let ordem = await this.#partRepo.proximaOrdem(sala.id);
        // "Todos os participantes devem comecar o jogo com 1000"
        let participante = new ParticipanteEntity(0, null, null, ordem, config.jogo.saldoInicial, sala, usuario);
        if (!await this.#partRepo.cadastrar(participante)) {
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
            if (!await this.#salaRepo.cadastrar(sala)) {
                throw new Error("Erro ao inserir sala no banco de dados");
            }

            // quem cria a sala ja entra nela como o primeiro participante
            await this.#criarParticipante(sala, req.usuario);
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
            if (typeof codigo !== "string" || !codigo.trim() || codigo.trim().length > 10) {
                return res.status(400).json({ msg: "Informe o codigo da sala." });
            }
            codigo = codigo.trim().toUpperCase();

            let sala = await this.#salaRepo.obterPorCodigo(codigo);
            if (!sala) {
                return res.status(404).json({ msg: "Sala nao encontrada. Confira o codigo." });
            }

            // ja esta na sala? entao so devolve a sala
            if (await this.#partRepo.obterAtivo(sala.id, req.usuario.id)) {
                return res.status(200).json(sala);
            }

            if (await this.#partRepo.contarAtivos(sala.id) >= config.jogo.maxJogadores) {
                return res.status(409).json({ msg: `A sala esta cheia (maximo de ${config.jogo.maxJogadores} jogadores).` });
            }

            // Se a pessoa ja jogou nessa sala e saiu, volta com o saldo que tinha (nao ganha 1000 de novo).
            let anterior = await this.#partRepo.obterUltimo(sala.id, req.usuario.id);
            if (anterior) {
                let ordem = await this.#partRepo.proximaOrdem(sala.id);
                await this.#partRepo.reativar(anterior.id, ordem);
            } else {
                await this.#criarParticipante(sala, req.usuario);
            }

            // avisa a mesa (se estiver aberta) que chegou alguem. Se a rodada ja estiver em andamento,
            // o novo jogador so participa da proxima (regra no MesaService).
            await mesaService.aoMudarParticipantes(sala.id);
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
            let participante = await this.#partRepo.obterAtivo(id, req.usuario.id);
            if (!participante) {
                return res.status(404).json({ msg: "Voce nao esta nessa sala." });
            }

            // marca a data de saida (par_dtsaida). O historico fica no banco.
            await this.#partRepo.registrarSaida(participante.id);
            // atualiza a mesa em andamento (cancela aposta / faz o jogador "parar")
            await mesaService.aoSair(id, req.usuario.id);

            return res.status(200).json({ msg: "Voce saiu da sala." });
        }
        catch (ex) {
            console.error("Erro ao sair da sala:", ex);
            return res.status(500).json({ msg: "Erro interno no servidor!" });
        }
    }
}
