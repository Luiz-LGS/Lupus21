import Database from "../utils/database.js";

// [FEITO] repositories/cartaRepository.js (novo)
// Enunciado: as cartas do dealer sao gravadas com par_id = NULL.
export default class CartaRepository {

    #banco;

    constructor() {
        this.#banco = new Database();
    }

    async cadastrar(entidade) {
        let sql = `insert into tb_carta (car_codigo, car_imagem, car_ordem, car_visivel, car_valor, car_naipe, par_id, rod_id)
                   values (?,?,?,?,?,?,?,?)`;
        let valores = [
            entidade.codigo, entidade.imagem, entidade.ordem, entidade.visivel, entidade.valor, entidade.naipe,
            entidade.participante ? entidade.participante.id : null,   // null => carta do dealer
            entidade.rodada.id
        ];

        let idGerado = await this.#banco.ExecutaComandoLastInserted(sql, valores);
        if (idGerado) {
            entidade.id = idGerado;
            return true;
        }
        return false;
    }

    // Vira para cima a carta oculta do dealer (car_visivel 'N' -> 'S').
    async revelar(id) {
        let sql = "update tb_carta set car_visivel = 'S' where car_id = ?";
        return await this.#banco.ExecutaComandoNonQuery(sql, [id]);
    }
}
