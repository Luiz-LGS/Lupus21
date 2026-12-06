
import mysql from 'mysql2';
import config from './config.js';

let pool = null;

function obterPool() {
    if (!pool) {
        pool = mysql.createPool({
            ...config.db,
            idleTimeout: 30000,
            connectionLimit: 10,
            decimalNumbers: true
        });
    }

    return pool;
}

export default class Database {

    #conexao;

    get conexao() {
        return this.#conexao;
    }

    set conexao(conexao) {
        this.#conexao = conexao;
    }

    constructor() {
        this.#conexao = obterPool();
    }

    async ExecutaTransacao(acao) {

        const conexao = await this.#conexao.promise().getConnection();

        try {
            await conexao.beginTransaction();

            const resultado = await acao(conexao);

            await conexao.commit();

            return resultado;
        }
        catch (erro) {
            await conexao.rollback();
            throw erro;
        }
        finally {
            conexao.release();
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
        });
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
        });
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
        });
    }
}
