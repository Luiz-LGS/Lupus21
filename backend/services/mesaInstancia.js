// [FEITO] services/mesaInstancia.js (novo)
// Cria UMA unica mesa de jogo para o servidor inteiro, ligando o motor (MesaService)
// aos repositories reais e a Deck API real.
// O controller de salas e o WebSocket importam esta mesma instancia, entao os dois
// enxergam o mesmo estado em memoria.
import { MesaService } from "./mesaService.js";
import DeckApi from "../utils/deckApi.js";
import SalaRepository from "../repositories/salaRepository.js";
import ParticipanteRepository from "../repositories/participanteRepository.js";
import RodadaRepository from "../repositories/rodadaRepository.js";
import ApostaRepository from "../repositories/apostaRepository.js";
import TurnoRepository from "../repositories/turnoRepository.js";
import CartaRepository from "../repositories/cartaRepository.js";

const mesaService = new MesaService({
    repos: {
        sala: new SalaRepository(),
        participante: new ParticipanteRepository(),
        rodada: new RodadaRepository(),
        aposta: new ApostaRepository(),
        turno: new TurnoRepository(),
        carta: new CartaRepository()
    },
    deck: new DeckApi()
});

export default mesaService;
