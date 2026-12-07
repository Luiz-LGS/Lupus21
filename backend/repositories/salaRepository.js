import Database from "../utils/database.js";
import SalaEntity from "../entities/salaEntity.js";

// [FEITO] repositories/salaRepository.js (novo)
// Requisitos: "Criacao de uma nova sala", "Exibir as salas do usuario" e "Entrar em uma sala atraves do codigo".
export default class SalaRepository {

    #banco;

    constructor() {
        this.#banco = new Database();
    }

    // Grava a sala. O id gerado volta dentro da propria entidade (padrao do professor).
    async cadastrar(entidade, conexao = null) {
        let sql = "insert into tb_sala (sal_nome, usu_id) values (?,?)";
        let valores = [entidade.nome, entidade.usuario.id];

        let idGerado;
        if (conexao) {
            let [resultado] = await conexao.query(sql, valores);
            idGerado = resultado.insertId;
        } else {
            idGerado = await this.#banco.ExecutaComandoLastInserted(sql, valores);
        }
        if (idGerado) {
            entidade.id = idGerado;
            entidade.codigo = String(idGerado);
            return true;
        }
        return false;
    }

    async obterPorId(id) {
        let sql = "select * from tb_sala where sal_id = ?";
        let rows = await this.#banco.ExecutaComando(sql, [id]);
        return rows.length > 0 ? SalaEntity.toMap(rows[0]) : null;
    }

    async obterPorCodigo(codigo) {
        let sql = "select * from tb_sala where sal_id = ?";
        let rows = await this.#banco.ExecutaComando(sql, [codigo]);
        return rows.length > 0 ? SalaEntity.toMap(rows[0]) : null;
    }

    // "Exibir as salas do usuario": salas em que ele e participante ATIVO (par_dtsaida nulo).
    // Traz junto quantos participantes ativos cada sala tem.
    async listarDoUsuario(usuarioId) {
        let sql = `select s.*,
                          (select count(*) from tb_participante p2
                            where p2.sal_id = s.sal_id and p2.par_dtsaida is null) as qtd_participantes
                     from tb_sala s
                    inner join tb_participante p on p.sal_id = s.sal_id
                    where p.usu_id = ? and p.par_dtsaida is null
                    order by s.sal_id desc`;
        let rows = await this.#banco.ExecutaComando(sql, [usuarioId]);
        let lista = [];
        for (let row of rows) {
            let sala = SalaEntity.toMap(row);
            sala.qtdParticipantes = Number(row["qtd_participantes"]);
            lista.push(sala);
        }
        return lista;
    }
}
