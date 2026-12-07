import Entity from "./entity.js";
import SalaEntity from "./salaEntity.js";
import UsuarioEntity from "./usuarioEntity.js";

// [CORRIGIDO] FKs guardam objetos (sala, usuario), como no padrao do professor.
export default class ParticipanteEntity extends Entity {

    #id;
    #dataEntrada;
    #dataSaida;
    #ordem;
    #saldo;
    #sala;
    #usuario;

    get id(){
        return this.#id;
    }

    set id(value){
        this.#id = value;
    }


    get dataEntrada(){
        return this.#dataEntrada;
    }

    set dataEntrada(value){
        this.#dataEntrada = value;
    }


    get dataSaida(){
        return this.#dataSaida;
    }

    set dataSaida(value){
        this.#dataSaida = value;
    }


    get ordem(){
        return this.#ordem;
    }

    set ordem(value){
        this.#ordem = value;
    }


    get saldo(){
        return this.#saldo;
    }

    set saldo(value){
        this.#saldo = value;
    }


    get sala(){
        return this.#sala;
    }

    set sala(value){
        this.#sala = value;
    }

    
    get usuario(){
        return this.#usuario;
    }

    set usuario(value){
        this.#usuario = value;
    }

    constructor(id, dataEntrada, dataSaida, ordem, saldo, sala, usuario) {
        super();
        this.#id = id;
        this.#dataEntrada = dataEntrada;
        this.#dataSaida = dataSaida;
        this.#ordem = ordem;
        this.#saldo = saldo;
        this.#sala = sala;
        this.#usuario = usuario;
    }

    static toMap(row) {
        return new ParticipanteEntity(row["par_id"],
            row["par_dtentrada"],
            row["par_dtsaida"],
            row["par_ordem"],
            row["par_saldo"],
            new SalaEntity(row["sal_id"]),
            //a consulta faz join com tb_usuario, entao ja vem o nome e o e-mail do jogador
            new UsuarioEntity(row["usu_id"], row["usu_nome"], row["usu_email"])
        );
    }


}
