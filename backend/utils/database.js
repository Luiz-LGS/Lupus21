import mysql from 'mysql2'

//um unico pool para o servidor todo (cada "new Database()" reaproveita o mesmo,
//senao cada repositorio abriria ate 50 conexoes novas no banco)
const pool = mysql.createPool({
    host: '132.226.245.178', //endereço do nosso banco de dados na nuvem
    database: 'PFS2_10442519533', //a database de cada um de vocês possui a nomenclatura PFS2_(RA)
    user: '10442519533', // usuario e senha de cada um de vocês é o RA
    password: '10442519533',
    idleTimeout: 30000,
    connectionLimit: 50,
    decimalNumbers: true //devolve DECIMAL (ex.: saldo) como numero e nao como texto
});

export default class Database {

    #conexao;

    get conexao() { return this.#conexao; } set conexao(conexao) { this.#conexao = conexao; }

    constructor() {

        this.#conexao = pool;
    }

    //executa varios comandos em uma transacao de verdade (mesma conexao do inicio ao fim):
    //se der erro em qualquer um, desfaz tudo (rollback). Usado ao criar sala e ao encerrar rodada.
    async ExecutaTransacao(acao) {
        const cnn = await this.#conexao.promise().getConnection();
        try {
            await cnn.beginTransaction();
            const resultado = await acao(cnn);
            await cnn.commit();
            return resultado;
        } catch (erro) {
            await cnn.rollback();
            throw erro;
        } finally {
            cnn.release();
        }
    }

    ExecutaComando(sql, valores) {
        var cnn = this.#conexao;
        return new Promise(function (res, rej) {
            cnn.query(sql, valores, function (error, results, fields) {
                if (error)
                    rej(error);
                else
                    res(results);
            });
        })
    }

    ExecutaComandoNonQuery(sql, valores) {
        var cnn = this.#conexao;
        return new Promise(function (res, rej) {
            cnn.query(sql, valores, function (error, results, fields) {
                if (error)
                    rej(error);
                else
                    res(results.affectedRows > 0);
            });
        })
    }

    ExecutaComandoLastInserted(sql, valores) {
        var cnn = this.#conexao;
        return new Promise(function (res, rej) {
            cnn.query(sql, valores, function (error, results, fields) {
                if (error)
                    rej(error);
                else
                    res(results.insertId);
            });
        })
    }

    AbreTransacao() {
        var cnn = this.#conexao;
        return new Promise(function (res, rej) {
            cnn.query("START TRANSACTION", function (error, results, fields) {
                if (error)
                    rej(error);
                else
                    res(results);
            });
        })
    }

    Rollback() {
        var cnn = this.#conexao;
        return new Promise(function (res, rej) {
            cnn.query("ROLLBACK", function (error, results, fields) {
                if (error)
                    rej(error);
                else
                    res(results);
            });
        })
    }

    Commit() {
        var cnn = this.#conexao;
        return new Promise(function (res, rej) {
            cnn.query("COMMIT", function (error, results, fields) {
                if (error)
                    rej(error);
                else
                    res(results);
            });
        })
    }


}


