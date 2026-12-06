import UsuarioEntity from "../entities/usuarioEntity.js";
import Database from "../utils/database.js";
import { conferirSenha, gerarHash } from '../utils/senha.js';

// [AULA] Repository no padrao do professor (usuarioRepository.js): recebe/devolve ENTIDADES,
// o SQL fica so aqui, e usa a classe Database com ExecutaComando / ExecutaComandoLastInserted.
export default class UsuarioRepository {

    #banco;

    constructor(){
        this.#banco = new Database();
    }

    async listar(){

        let sql = "select * from tb_usuario";

        let rows = await this.#banco.ExecutaComando(sql);

        let lista = [];

        if(rows.length > 0){
            for(let row of rows){
                lista.push(UsuarioEntity.toMap(row));
            }
        }

        return lista;

    }

    async cadastrar(entidade){
        // per_id nao e informado: o banco aplica DEFAULT 1 (usuario comum). O cadastro publico
        // NAO pode escolher o perfil Administrador (regra do sql/adicionar-perfil.sql).
        let sql = "insert into tb_usuario (usu_nome, usu_email, usu_senha, per_id) values (?,?,?,1)";

        let valores = [entidade.nome, entidade.email, entidade.senha];

        let idGerado = await this.#banco.ExecutaComandoLastInserted(sql, valores);

        if(idGerado){
            entidade.id = idGerado;
            return true;
        }

        else{
            return false;
        }
    }

    // [FEITO] Login com hash: busca pelo e-mail e confere a senha com scrypt (utils/senha.js).
    // Contas antigas em texto puro sao migradas para hash no primeiro login correto.
    async obterPorEmailSenha(email, senha){

        if (typeof email !== 'string' || typeof senha !== 'string' || senha.length > 200) return null;
        let usuario = await this.obterPorEmail(email.trim().toLowerCase());
        if (!usuario || !await conferirSenha(senha, usuario.senha)) return null;
        if (!usuario.senha.startsWith('scrypt:')) {
            let hash = await gerarHash(senha);
            await this.#banco.ExecutaComandoNonQuery('update tb_usuario set usu_senha = ? where usu_id = ?', [hash, usuario.id]);
            usuario.senha = hash;
        }
        return usuario;

    }

    async obterPorEmail(email) {
        let rows = await this.#banco.ExecutaComando('select * from tb_usuario where lower(usu_email) = ? limit 1', [email]);
        return rows.length ? UsuarioEntity.toMap(rows[0]) : null;
    }

    async obterPorId(id){

        let sql = "select * from tb_usuario where usu_id = ?";

        let valores = [id];

        let rows = await this.#banco.ExecutaComando(sql, valores);

        if(rows.length > 0){
            return UsuarioEntity.toMap(rows[0]);
        }

        return null;

    }

}
