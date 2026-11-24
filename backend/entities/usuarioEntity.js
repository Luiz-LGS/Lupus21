import Entity from "./entity.js";

export default class UsuarioEntity extends Entity{

    #id;
    #nome;
    #email;
    #senha;
    #perfilId;
    #perfilDescricao;

    get perfilId(){
        return this.#perfilId;
    }

    set perfilId(value){
        this.#perfilId = value;
    }

    get perfilDescricao(){
        return this.#perfilDescricao;
    }

    set perfilDescricao(value){
        this.#perfilDescricao = value;
    }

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

    get email(){
        return this.#email;
    }

    set email(value){
        this.#email = value;
    }

    get senha(){
        return this.#senha;
    }

    set senha(value){
        this.#senha = value;
    }

    constructor(id, nome, email, senha, perfilId = 1, perfilDescricao = 'Usuario'){
        super();
        this.#id = id;
        this.#nome = nome;
        this.#email = email;
        this.#senha = senha;
        this.#perfilId = perfilId;
        this.#perfilDescricao = perfilDescricao;
    }

    toJSON() {
        return {
            id: this.id,
            nome: this.nome,
            email: this.email,
            perfilId: this.perfilId,
            perfilDescricao: this.perfilDescricao
        };
    }

    static toMap(row){
        return new UsuarioEntity(row["usu_id"],
            row["usu_nome"],
            row["usu_email"],
            row["usu_senha"],
            row["per_id"],
            row["per_descricao"]
        );
    }

}
