import Entity from "./entity.js";
import ParticipanteEntity from "./participanteEntity.js";
import RodadaEntity from "./rodadaEntity.js";

// Turno de um jogador numa rodada. Enunciado: o turno do DEALER e guardado com participante = null
// (coluna par_id NULL).
export default class TurnoEntity extends Entity{

    #id;
    #somaCartas;
    #status;        // 'Jogando' | 'Estourou' | 'Ganhou' | 'Perdeu' | 'Empatou'
    #participante;  // null = dealer
    #rodada;

    get id(){ return this.#id; } set id(value){ this.#id = value; }
    get somaCartas(){ return this.#somaCartas; } set somaCartas(value){ this.#somaCartas = value; }
    get status(){ return this.#status; } set status(value){ this.#status = value; }
    get participante(){ return this.#participante; } set participante(value){ this.#participante = value; }
    get rodada(){ return this.#rodada; } set rodada(value){ this.#rodada = value; }

    constructor(id, somaCartas, status, participante, rodada){
        super();
        this.#id = id;
        this.#somaCartas = somaCartas;
        this.#status = status;
        this.#participante = participante;
        this.#rodada = rodada;
    }

    static toMap(row){
        return new TurnoEntity(row["tur_id"],
            row["tur_somacartas"],
            row["tur_status"],
            // [FEITO] par_id NULL = turno do dealer
            row["par_id"] ? new ParticipanteEntity(row["par_id"]) : null,
            // [CORRIGIDO] antes era new RodadaEntity("rod_id"): passava o TEXTO "rod_id" em vez do valor da linha
            new RodadaEntity(row["rod_id"])
        )
    }
}
