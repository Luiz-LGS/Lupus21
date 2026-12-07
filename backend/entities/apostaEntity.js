import Entity from "./entity.js";
import ParticipanteEntity from "./participanteEntity.js";
import RodadaEntity from "./rodadaEntity.js";

export default class ApostaEntity extends Entity{

    #id;
    #valor;
    #participante;
    #rodada;

    get id(){
        return this.#id;
    }

    set id(value){
        this.#id = value;
    }

    get valor(){
        return this.#valor;
    }

    set valor(value){
        this.#valor = value;
    }

    get participante(){
        return this.#participante;
    }

    set participante(value){
        this.#participante = value;
    }

    get rodada(){
        return this.#rodada;
    }

    set rodada(value){
        this.#rodada = value;
    }

    constructor(id, valor, participante, rodada){
        super();
        this.#id = id;
        this.#valor = valor;
        this.#participante = participante;
        this.#rodada = rodada;
    }

    // [CORRIGIDO] O toMap antigo nao recebia o parametro "row" (daria ReferenceError ao ser chamado).
    static toMap(row) {
        return new ApostaEntity(row["apo_id"],
            Number(row["apo_valor"]),
            new ParticipanteEntity(row["par_id"]),
            new RodadaEntity(row["rod_id"])
        );
    }

}
