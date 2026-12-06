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

    // Quando o jogador estoura, a perda e gravada no mesmo momento.
    // O turno e o saldo ficam na mesma transacao, sem descontar duas vezes.
    async registrarEstouro(id, turnoId, parId, soma, aposta) {
        return this.#banco.ExecutaTransacao(async conexao => {
            const [rodadas] = await conexao.query('select rod_dtfim from tb_rodada where rod_id = ? for update', [id]);
            if (!rodadas.length || rodadas[0].rod_dtfim !== null) {
                throw new Error('Rodada ja encerrada ou inexistente.');
            }
            const [turnos] = await conexao.query('select tur_status from tb_turno where tur_id = ? and rod_id = ? and par_id = ? for update', [turnoId, id, parId]);
            if (!turnos.length) throw new Error('Turno nao encontrado.');
            if (turnos[0].tur_status === 'Estourou') return false;
            if (turnos[0].tur_status !== 'Jogando') throw new Error('Turno ja encerrado.');
            const [saldo] = await conexao.query('update tb_participante set par_saldo = par_saldo - ? where par_id = ? and par_saldo >= ?', [aposta, parId, aposta]);
            if (saldo.affectedRows !== 1) throw new Error('Saldo insuficiente para liquidar estouro.');
            const [turno] = await conexao.query("update tb_turno set tur_somacartas = ?, tur_status = 'Estourou' where tur_id = ?", [soma, turnoId]);
            if (turno.affectedRows !== 1) throw new Error('Nao foi possivel atualizar o turno.');
            return true;
        });
    }

    // Os demais saldos e resultados sao gravados juntos no fim da rodada.
    async liquidar(id, pagamentos, turnoDealerId, somaDealer, statusDealer) {
        return this.#banco.ExecutaTransacao(async conexao => {
            const [rodadas] = await conexao.query('select rod_dtfim from tb_rodada where rod_id = ? for update', [id]);
            if (!rodadas.length || rodadas[0].rod_dtfim !== null) {
                throw new Error('Rodada ja encerrada ou inexistente.');
            }
            for (const p of pagamentos) {
                const [turnos] = await conexao.query('select tur_status from tb_turno where tur_id = ? and rod_id = ? and par_id = ? for update', [p.turnoId, id, p.parId]);
                if (!turnos.length) throw new Error('Turno nao encontrado.');
                // Estouro ja foi debitado em registrarEstouro.
                if (turnos[0].tur_status === 'Estourou') {
                    if (p.status !== 'Estourou') throw new Error('Resultado de estouro inconsistente.');
                    continue;
                }
                if (p.variacao !== 0) {
                    const [saldo] = await conexao.query('update tb_participante set par_saldo = par_saldo + ? where par_id = ? and par_saldo + ? >= 0', [p.variacao, p.parId, p.variacao]);
                    if (saldo.affectedRows !== 1) throw new Error('Nao foi possivel liquidar saldo.');
                }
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
    // Ao ligar o servidor fechamos as rodadas pendentes. Os estouros ja debitados
    // permanecem; as demais apostas nao foram descontadas.
    async encerrarPendentes() {
        let sql = "update tb_rodada set rod_dtfim = now() where rod_dtfim is null";
        return await this.#banco.ExecutaComandoNonQuery(sql);
    }
}
