import jwt from 'jsonwebtoken';
import UsuarioRepository from '../repositories/usuarioRepository.js';


const segredo = "7Iw#z}Jbbflj;[E@mS|a,16RCn2.5\=1J-1AR(oHJTxQ9$UrfZ";

export default class AuthMiddleware {

    gerarJWT(id, nome, email, perfilId) {
        let token = jwt.sign({ id, nome, email, perfilId}, segredo, {expiresIn: "10h"})
        return token;

    }

    async validar(req, res, next) {
        let token = req.cookies && req.cookies["Lupus-21"];
        if (!token) {
            return res.status(401).json({msg: "Faca login para continuar."});
        }

        let payload;
        try {
            payload = jwt.verify(token, segredo);
        } catch {
            return res.status(401).json({msg: "Sessao invalida ou expirada. Faca login novamente."});
        }

        try {
            let repo = new UsuarioRepository();
            let usuario = await repo.obterPorId(payload.id);
            if (!usuario) {
                return res.status(401).json({msg: "Usuario nao encontrado. Faca login novamente."});
            }
            // Consulta o perfil atual no banco, mesmo se ele mudou depois do login.
            req.usuario = usuario;
            return next();
        } catch (erro) {
            console.error("Erro ao validar sessao:", erro.code || erro.name);
            return res.status(500).json({msg: "Erro interno no servidor."});
        }
    }

    validarAdmin(req, res, next) {
        if (!req.usuario || req.usuario.perfilId !== 2) {
            return res.status(403).json({msg: "Acesso permitido somente para administradores."});
        }
        return next();
    }

}
