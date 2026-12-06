import Entity from "./entity.js";
import PerfilEntity from "./perfilEntity.js";

export default class UsuarioEntity extends Entity{

    #id;
    #nome;
    #email;
    #senha;
    // [FEITO] perfil (1 = Usuario, 2 = Administrador). Guardamos o objeto PerfilEntity,
    // como o professor faz em usuarioEntity.js (usuario.perfil.id).
    #perfil;

    get id(){ return this.#id; } set id(value){ this.#id = value; }
    get nome(){ return this.#nome; } set nome(value){ this.#nome = value; }
    get email(){ return this.#email; } set email(value){ this.#email = value; }
    get senha(){ return this.#senha; } set senha(value){ this.#senha = value; }
    get perfil(){ return this.#perfil; } set perfil(value){ this.#perfil = value; }

    constructor(id, nome, email, senha, perfil){
        super();
        this.#id = id;
        this.#nome = nome;
        this.#email = email;
        this.#senha = senha;
        // quem nao informa o perfil e usuario comum (per_id 1, igual ao DEFAULT do banco)
        this.#perfil = perfil ?? new PerfilEntity(1);
    }

    get administrador(){ return this.#perfil?.id === 2; }

    // A senha NUNCA sai nas respostas da API.
    toJSON() {
        return { id: this.id, nome: this.nome, email: this.email, perfil: this.perfil, perfilId: this.perfil?.id, perfilDescricao: this.perfil?.descricao };
    }

    static toMap(row){
        return new UsuarioEntity(row["usu_id"],
            row["usu_nome"],
            row["usu_email"],
            row["usu_senha"],
            new PerfilEntity(row["per_id"], row["per_descricao"] ?? (row["per_id"] === 2 ? 'Administrador' : 'Usuario'))
        );
    }

}
