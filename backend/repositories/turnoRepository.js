import Database from "../utils/database.js";

// [FEITO] repositories/turnoRepository.js (novo)
// Enunciado: o turno do dealer e gravado com par_id = NULL.
export default class TurnoRepository {

    #banco;

    constructor() {
        this.#banco = new Database();
    }

    async cadastrar(entidade) {
        let sql = "insert into tb_turno (tur_somacartas, tur_status, par_id, rod_id) values (?,?,?,?)";
        // participante null => dealer => par_id NULL
        let valores = [entidade.somaCartas, entidade.status, entidade.participante ? entidade.participante.id : null, entidade.rodada.id];

        let idGerado = await this.#banco.ExecutaComandoLastInserted(sql, valores);
        if (idGerado) {
            entidade.id = idGerado;
            return true;
        }
        return false;
    }

    // Atualiza a soma das cartas e o status (Jogando -> Estourou / Ganhou / Perdeu / Empatou).
    async atualizar(entidade) {
        let sql = "update tb_turno set tur_somacartas = ?, tur_status = ? where tur_id = ?";
        return await this.#banco.ExecutaComandoNonQuery(sql, [entidade.somaCartas, entidade.status, entidade.id]);
    }
}
