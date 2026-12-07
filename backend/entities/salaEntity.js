import Entity from "./entity.js";
import UsuarioEntity from "./usuarioEntity.js";


export default class SalaEntity extends Entity{

    #id;
    #nome;
    #codigo;
    #usuario;       
    #qtdParticipantes;

    get id(){
        return this.#id;
    }

    set id(value){
        this.#id = value;
    }


    get nome(){
        return this.#nome;
    }

    set nome(value){
        this.#nome = value;
    }


    get codigo(){
        return this.#codigo;
    }

    set codigo(value){
        this.#codigo = value;
    }


    get usuario(){
        return this.#usuario;
    }

    set usuario(value){
        this.#usuario = value;
    }


    get qtdParticipantes(){
        return this.#qtdParticipantes;
    }

    set qtdParticipantes(value){
        this.#qtdParticipantes = value;
    }

    constructor(id, nome, codigo, usuario){
        super();
        this.#id = id;
        this.#nome = nome;
        this.#codigo = codigo;
        this.#usuario = usuario;
    }

    static toMap(row) {
        return new SalaEntity(row["sal_id"],
            row["sal_nome"],
            String(row["sal_id"]), //o codigo da sala e o proprio id
            new UsuarioEntity(row["usu_id"])
        );
    }


}
