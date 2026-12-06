import Database from "../utils/database.js";
import ParticipanteEntity from "../entities/participanteEntity.js";

// [FEITO] repositories/participanteRepository.js (novo)
// Participante = o usuario DENTRO de uma sala (guarda saldo, ordem de jogada, entrada e saida).
export default class ParticipanteRepository {

    #banco;

    constructor() {
        this.#banco = new Database();
    }

    // Entrada de um jogador novo na sala. par_saldo comeca com 1000 (vem da entidade) e
    // par_dtsaida fica NULL ate ele sair.
    async cadastrar(entidade, conexao = null) {
        let sql = `insert into tb_participante (par_dtentrada, par_dtsaida, par_ordem, par_saldo, sal_id, usu_id)
                   values (now(), null, ?, ?, ?, ?)`;
        let valores = [entidade.ordem, entidade.saldo, entidade.sala.id, entidade.usuario.id];

        let idGerado;
        if (conexao) {
            let [resultado] = await conexao.query(sql, valores);
            idGerado = resultado.insertId;
        } else {
            idGerado = await this.#banco.ExecutaComandoLastInserted(sql, valores);
        }
        if (idGerado) {
            entidade.id = idGerado;
            return true;
        }
        return false;
    }

    // Participante que esta na sala agora (ainda nao saiu).
    async obterAtivo(salaId, usuarioId) {
        let sql = `select p.*, u.usu_nome, u.usu_email
                     from tb_participante p
                    inner join tb_usuario u on u.usu_id = p.usu_id
                    where p.sal_id = ? and p.usu_id = ? and p.par_dtsaida is null
                    limit 1`;
        let rows = await this.#banco.ExecutaComando(sql, [salaId, usuarioId]);
        return rows.length > 0 ? ParticipanteEntity.toMap(rows[0]) : null;
    }

    // Ultima passagem do usuario pela sala (mesmo que ja tenha saido). Usada quando ele
    // volta para a sala: reaproveitamos a linha para ele manter o saldo que tinha.
    async obterUltimo(salaId, usuarioId) {
        let sql = `select p.*, u.usu_nome, u.usu_email
                     from tb_participante p
                    inner join tb_usuario u on u.usu_id = p.usu_id
                    where p.sal_id = ? and p.usu_id = ?
                    order by p.par_id desc limit 1`;
        let rows = await this.#banco.ExecutaComando(sql, [salaId, usuarioId]);
        return rows.length > 0 ? ParticipanteEntity.toMap(rows[0]) : null;
    }

    // Todos que estao na sala agora, na ordem de jogada.
    async listarAtivosDaSala(salaId) {
        let sql = `select p.*, u.usu_nome, u.usu_email
                     from tb_participante p
                    inner join tb_usuario u on u.usu_id = p.usu_id
                    where p.sal_id = ? and p.par_dtsaida is null
                    order by p.par_ordem, p.par_id`;
        let rows = await this.#banco.ExecutaComando(sql, [salaId]);
        let lista = [];
        for (let row of rows) {
            lista.push(ParticipanteEntity.toMap(row));
        }
        return lista;
    }

    // Proxima posicao na mesa (maior ordem entre os ativos + 1).
    async proximaOrdem(salaId) {
        let sql = "select coalesce(max(par_ordem), 0) + 1 as proxima from tb_participante where sal_id = ? and par_dtsaida is null";
        let rows = await this.#banco.ExecutaComando(sql, [salaId]);
        return Number(rows[0].proxima);
    }

    // Quantos estao na sala (para respeitar o limite de jogadores).
    async contarAtivos(salaId) {
        let sql = "select count(*) as total from tb_participante where sal_id = ? and par_dtsaida is null";
        let rows = await this.#banco.ExecutaComando(sql, [salaId]);
        return Number(rows[0].total);
    }

    // Volta para a sala mantendo o saldo: zera a saida e pega uma nova posicao na mesa.
    async reativar(id, ordem) {
        let sql = "update tb_participante set par_dtentrada = now(), par_dtsaida = null, par_ordem = ? where par_id = ?";
        return await this.#banco.ExecutaComandoNonQuery(sql, [ordem, id]);
    }

    // "Sair da sala": so marca a data de saida (o historico continua no banco).
    async registrarSaida(id) {
        let sql = "update tb_participante set par_dtsaida = now() where par_id = ? and par_dtsaida is null";
        return await this.#banco.ExecutaComandoNonQuery(sql, [id]);
    }

    // Soma (ou subtrai, se negativo) um valor no saldo. Feito no proprio SQL
    // ("par_saldo = par_saldo + ?") para ser atomico, sem ler e gravar em duas etapas.
    async atualizarSaldo(id, variacao) {
        let sql = "update tb_participante set par_saldo = par_saldo + ? where par_id = ?";
        return await this.#banco.ExecutaComandoNonQuery(sql, [variacao, id]);
    }
}
