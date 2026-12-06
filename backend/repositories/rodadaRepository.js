import Database from "../utils/database.js";

// [FEITO] repositories/rodadaRepository.js (novo)
// Cada rodada guarda o codigo do baralho da Deck of Cards API (rod_codigobaralho).
export default class RodadaRepository {

    #banco;

    constructor() {
        this.#banco = new Database();
    }

    async cadastrar(entidade) {
        let sql = "insert into tb_rodada (rod_codigobaralho, rod_dtinicio, sal_id) values (?, now(), ?)";
        let valores = [entidade.codigoBaralho, entidade.sala.id];

        let idGerado = await this.#banco.ExecutaComandoLastInserted(sql, valores);
        if (idGerado) {
            entidade.id = idGerado;
            return true;
        }
        return false;
    }

    // Marca o fim da rodada.
    async finalizar(id) {
        let sql = "update tb_rodada set rod_dtfim = now() where rod_id = ? and rod_dtfim is null";
        return await this.#banco.ExecutaComandoNonQuery(sql, [id]);
    }

    // Todos os saldos e resultados sao gravados juntos: uma falha desfaz o pagamento.
    async liquidar(id, pagamentos, turnoDealerId, somaDealer, statusDealer) {
        return this.#banco.ExecutaTransacao(async conexao => {
            const [rodadas] = await conexao.query('select rod_dtfim from tb_rodada where rod_id = ? for update', [id]);
            if (!rodadas.length || rodadas[0].rod_dtfim !== null) {
                throw new Error('Rodada ja encerrada ou inexistente.');
            }
            for (const p of pagamentos) {
                await conexao.query('update tb_participante set par_saldo = par_saldo + ? where par_id = ?', [p.variacao, p.parId]);
                await conexao.query('update tb_turno set tur_somacartas = ?, tur_status = ? where tur_id = ?', [p.soma, p.status, p.turnoId]);
            }
            await conexao.query('update tb_turno set tur_somacartas = ?, tur_status = ? where tur_id = ?', [somaDealer, statusDealer, turnoDealerId]);
            await conexao.query('update tb_rodada set rod_dtfim = now() where rod_id = ?', [id]);
        });
    }

    // Numero de rodadas ja feitas na sala (para mostrar "Rodada N").
    async contarDaSala(salaId) {
        let sql = "select count(*) as total from tb_rodada where sal_id = ?";
        let rows = await this.#banco.ExecutaComando(sql, [salaId]);
        return Number(rows[0].total);
    }

    // Se o servidor caiu no meio de uma rodada, ela ficaria "aberta" para sempre no banco.
    // Ao ligar o servidor fechamos as rodadas pendentes (nenhum saldo foi mexido nelas,
    // pois o saldo so e atualizado na resolucao da rodada).
    async encerrarPendentes() {
        let sql = "update tb_rodada set rod_dtfim = now() where rod_dtfim is null";
        return await this.#banco.ExecutaComandoNonQuery(sql);
    }
}
