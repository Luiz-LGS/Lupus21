import Entity from "./entity.js";
import UsuarioEntity from "./usuarioEntity.js";

// [CORRIGIDO] A chave estrangeira agora guarda o OBJETO (sala.usuario), nao um "usuarioId"
// que na verdade recebia uma entidade no toMap. E o mesmo padrao do contratoEntity do professor.
export default class SalaEntity extends Entity{

    #id;
    #nome;
    // [FEITO] codigo que o jogador digita para entrar na sala (o proprio sal_id, sem coluna adicional)
    #codigo;
    #usuario;       // dono (quem criou a sala)
    // nao e coluna: so aparece nas listagens (count de participantes ativos)
    #qtdParticipantes;

    get id(){ return this.#id; } set id(value){ this.#id = value; }
    get nome(){ return this.#nome; } set nome(value){ this.#nome = value; }
    get codigo(){ return this.#codigo; } set codigo(value){ this.#codigo = value; }
    get usuario(){ return this.#usuario; } set usuario(value){ this.#usuario = value; }
    get qtdParticipantes(){ return this.#qtdParticipantes; } set qtdParticipantes(value){ this.#qtdParticipantes = value; }

    constructor(id, nome, codigo, usuario){
        super();
        this.#id = id;
        this.#nome = nome;
        this.#codigo = codigo;
        this.#usuario = usuario;
    }

    static toMap(row){
        let sala = new SalaEntity(row["sal_id"],
            row["sal_nome"],
            String(row["sal_id"]),
            new UsuarioEntity(row["usu_id"])
        );
        if (row["qtd_participantes"] !== undefined) {
            sala.qtdParticipantes = Number(row["qtd_participantes"]);
        }
        return sala;
    }

    toJSON(){
        return {
            id: this.#id,
            nome: this.#nome,
            codigo: this.#codigo,
            donoId: this.#usuario?.id ?? null,
            qtdParticipantes: this.#qtdParticipantes
        };
    }
}
