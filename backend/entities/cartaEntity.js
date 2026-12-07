// [CORRIGIDO] Os imports antigos eram "./entity" (sem .js). Como o projeto usa ES Modules
// ("type": "module"), o Node exige a extensao e o servidor quebrava ao importar esta classe.
import Entity from "./entity.js";
import ParticipanteEntity from "./participanteEntity.js";
import RodadaEntity from "./rodadaEntity.js";

// Carta comprada na Deck of Cards API. participante = null => carta do DEALER.
export default class CartaEntity extends Entity{

    #id;
    #codigo;        // ex.: "AS" (Ás de espadas), "0H" (10 de copas)
    #imagem;        // URL do PNG da carta
    #ordem;         // ordem em que a carta foi dada na mao
    #visivel;       // 'S' | 'N'  (a 2a carta do dealer comeca 'N' = virada para baixo)
    #valor;
    #naipe;
    #participante;
    #rodada;

    get id(){
        return this.#id;
    }

    set id(value){
        this.#id = value;
    }

    get codigo(){
        return this.#codigo;
    }

    set codigo(value){
        this.#codigo = value;
    }

    get imagem(){
        return this.#imagem;
    }

    set imagem(value){
        this.#imagem = value;
    }

    get ordem(){
        return this.#ordem;
    }

    set ordem(value){
        this.#ordem = value;
    }

    get visivel(){
        return this.#visivel;
    }

    set visivel(value){
        this.#visivel = value;
    }

    get valor(){
        return this.#valor;
    }

    set valor(value){
        this.#valor = value;
    }

    get naipe(){
        return this.#naipe;
    }

    set naipe(value){
        this.#naipe = value;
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

    constructor(id, codigo, imagem, ordem, visivel, valor, naipe, participante, rodada){
        super();
        this.#id = id;
        this.#codigo = codigo;
        this.#imagem = imagem;
        this.#ordem = ordem;
        this.#visivel = visivel;
        this.#valor = valor;
        this.#naipe = naipe;
        this.#participante = participante;
        this.#rodada = rodada;
    }

    static toMap(row) {
        return new CartaEntity(row["car_id"],
            row["car_codigo"],
            row["car_imagem"],
            row["car_ordem"],
            row["car_visivel"],
            row["car_valor"],
            row["car_naipe"],
            new ParticipanteEntity(row["par_id"]),
            new RodadaEntity(row["rod_id"])
        );
    }

}
