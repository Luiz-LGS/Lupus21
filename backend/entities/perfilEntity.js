import Entity from "./entity.js";

// [FEITO] Entidade do perfil (tb_perfil: 1 = Usuario, 2 = Administrador).
// Igual ao perfilEntity.js do projeto do professor. O grupo ja tinha criado a tabela tb_perfil.
export default class PerfilEntity extends Entity {

    #id;
    #descricao;

    get id() { return this.#id; } set id(value) { this.#id = value; }
    get descricao() { return this.#descricao; } set descricao(value) { this.#descricao = value; }

    constructor(id, descricao) {
        super();
        this.#id = id;
        this.#descricao = descricao;
    }

    static toMap(row) {
        return new PerfilEntity(row["per_id"], row["per_descricao"]);
    }

    toJSON() {
        return { id: this.#id, descricao: this.#descricao };
    }
}
