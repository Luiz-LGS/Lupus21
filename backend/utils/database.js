import mysql from 'mysql2'
import config from './config.js';

// [CORRIGIDO] Antes, CADA "new Database()" criava um pool novo com 50 conexoes. Como cada
// repository faz "new Database()", o servidor abria dezenas de pools e o MySQL da turma
// responderia "Too many connections". Agora existe UM pool para o processo inteiro e todas
// as instancias de Database reutilizam ele. A classe continua com os mesmos metodos da aula.
// [CORRIGIDO] As credenciais vem do .env (utils/config.js), nao ficam mais no codigo.
let pool = null;
function obterPool() {
    if (!pool) {
        pool = mysql.createPool({
            ...config.db,
            idleTimeout: 30000,
            connectionLimit: 10,
            // [FEITO] Sem isso o mysql2 devolve DECIMAL como texto ("1000.00") e o saldo
            // (par_saldo DECIMAL(10,2)) viraria string no meio das contas do jogo.
            decimalNumbers: true
        });
    }
    return pool;
}

export default class Database {

    #conexao;

    get conexao() { return this.#conexao;} set conexao(conexao) { this.#conexao = conexao; }

    constructor() {
        this.#conexao = obterPool();
    }

    // Uma transacao precisa usar a MESMA conexao do inicio ao fim.
    async ExecutaTransacao(acao) {
        const conexao = await this.#conexao.promise().getConnection();
        try {
            await conexao.beginTransaction();
            const resultado = await acao(conexao);
            await conexao.commit();
            return resultado;
        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }
    }

    ExecutaComando(sql, valores) {
        var cnn = this.#conexao;
        return new Promise(function(res, rej) {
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
        return new Promise(function(res, rej) {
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
        return new Promise(function(res, rej) {
            cnn.query(sql, valores, function (error, results, fields) {
                if (error) 
                    rej(error);
                else 
                    res(results.insertId);
            });
        })
    }

    // OBS: estes tres metodos de transacao ja existiam no projeto do grupo, mas NAO sao usados
    // no jogo: com um pool, cada query pode sair por uma conexao diferente, entao o START
    // TRANSACTION e o COMMIT nao garantem estar na mesma conexao. Os updates do jogo foram
    // escritos para serem atomicos sozinhos (ex.: "par_saldo = par_saldo + ?").
    AbreTransacao(){
        var cnn = this.#conexao;
        return new Promise(function(res, rej) {
            cnn.query("START TRANSACTION", function (error, results, fields) {
                if (error) 
                    rej(error);
                else 
                    res(results);
            });
        })
    }

    Rollback(){
        var cnn = this.#conexao;
        return new Promise(function(res, rej) {
            cnn.query("ROLLBACK", function (error, results, fields) {
                if (error) 
                    rej(error);
                else 
                    res(results);
            });
        })
    }

    Commit(){
        var cnn = this.#conexao;
        return new Promise(function(res, rej) {
            cnn.query("COMMIT", function (error, results, fields) {
                if (error) 
                    rej(error);
                else 
                    res(results);
            });
        })
    }

}
