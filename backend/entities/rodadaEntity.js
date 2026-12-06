import Entity from "./entity.js";
import SalaEntity from "./salaEntity.js";

export default class RodadaEntity extends Entity{

    #id;
    #codigoBaralho;     // deck_id da Deck of Cards API (rod_codigobaralho)
    #dataInicio;
    #dataFim;
    #sala;

    get id(){ return this.#id; } set id(value){ this.#id = value; }
    get codigoBaralho(){ return this.#codigoBaralho; } set codigoBaralho(value){ this.#codigoBaralho = value; }
    get dataInicio(){ return this.#dataInicio; } set dataInicio(value){ this.#dataInicio = value; }
    get dataFim(){ return this.#dataFim; } set dataFim(value){ this.#dataFim = value; }
    get sala(){ return this.#sala; } set sala(value){ this.#sala = value; }

    constructor(id, codigoBaralho, dataInicio, dataFim, sala){
        super();
        this.#id = id;
        this.#codigoBaralho = codigoBaralho;
        this.#dataInicio = dataInicio;
        this.#dataFim = dataFim;
        this.#sala = sala;
    }

    // [CORRIGIDO] O toMap antigo nao lia rod_codigobaralho e procurava a coluna "dtfim"
    // (o nome certo e rod_dtfim), entao os argumentos ficavam deslocados.
    static toMap(row){
        return new RodadaEntity(row["rod_id"],
            row["rod_codigobaralho"],
            row["rod_dtinicio"],
            row["rod_dtfim"],
            new SalaEntity(row["sal_id"])
        );
    }
}
