import Database from "../utils/database.js";

// [FEITO] repositories/apostaRepository.js (novo): uma aposta por participante por rodada.
export default class ApostaRepository {

    #banco;

    constructor() {
        this.#banco = new Database();
    }

    async cadastrar(entidade) {
        let sql = "insert into tb_aposta (apo_valor, par_id, rod_id) values (?,?,?)";
        let valores = [entidade.valor, entidade.participante.id, entidade.rodada.id];

        let idGerado = await this.#banco.ExecutaComandoLastInserted(sql, valores);
        if (idGerado) {
            entidade.id = idGerado;
            return true;
        }
        return false;
    }

    // Usado quando o jogador sai da sala antes das cartas serem distribuidas (aposta cancelada).
    async excluir(id) {
        let sql = "delete from tb_aposta where apo_id = ?";
        return await this.#banco.ExecutaComandoNonQuery(sql, [id]);
    }
}
