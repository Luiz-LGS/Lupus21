import UsuarioEntity from "../entities/usuarioEntity.js";
import Database from "../utils/database.js";
import { conferirSenha, gerarHash } from '../utils/senha.js';

export default class UsuarioRepository {

    #banco;

    constructor(){
        this.#banco = new Database();
    }

    async listar(){

        let sql = `select u.*, p.per_descricao
                   from tb_usuario u
                   inner join tb_perfil p on p.per_id = u.per_id`;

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

    async obterPorEmailSenha(email, senha){

        if (typeof email !== 'string' || typeof senha !== 'string' || senha.length > 200) {
            return null;
        }
        let usuario = await this.obterPorEmail(email.trim().toLowerCase());
        if (!usuario) {
            return null;
        }
        let senhaCorreta = await conferirSenha(senha, usuario.senha);
        if (!senhaCorreta) {
            return null;
        }
        // Atualiza contas antigas que ainda possuem senha sem hash.
        if (!usuario.senha.startsWith('scrypt:')) {
            let hash = await gerarHash(senha);
            let sql = 'update tb_usuario set usu_senha = ? where usu_id = ?';
            let valores = [hash, usuario.id];
            await this.#banco.ExecutaComandoNonQuery(sql, valores);
            usuario.senha = hash;
        }
        return usuario;

    }

    async obterPorEmail(email) {
        let sql = `select u.*, p.per_descricao
                   from tb_usuario u
                   inner join tb_perfil p on p.per_id = u.per_id
                   where lower(u.usu_email) = ? limit 1`;
        let valores = [email];
        let rows = await this.#banco.ExecutaComando(sql, valores);
        if (rows.length > 0) {
            return UsuarioEntity.toMap(rows[0]);
        }
        return null;
    }

    async obterPorId(id){

        let sql = `select u.*, p.per_descricao
                   from tb_usuario u
                   inner join tb_perfil p on p.per_id = u.per_id
                   where u.usu_id = ?`;

        let valores = [id];

        let rows = await this.#banco.ExecutaComando(sql, valores);

        if(rows.length > 0){
            return UsuarioEntity.toMap(rows[0]);
        }

        return null;

    }






}
