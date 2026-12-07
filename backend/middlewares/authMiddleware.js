import jwt from 'jsonwebtoken';
import UsuarioRepository from '../repositories/usuarioRepository.js';
const SEGREDO = "6AtqeroPr@DLWVKLAC3hZ4wgfybgZz"


export default class AuthMiddleware {

    gerarJWT(id, nome, email) {
        //o token vale 10 horas, o mesmo tempo do cookie
        let token = jwt.sign({ id, nome, email }, SEGREDO, { expiresIn: "10h" });
        return token;
    }

    //verifica o token e devolve o payload, ou null se for invalido
    //(tambem usado pelo WebSocket em sockets/socket.js)
    static lerToken(token) {
        try {
            return jwt.verify(token, SEGREDO);
        } catch {
            return null;
        }
    }

    async validar(req, res, next) {
        let token = req.cookies['Lupus-21'];
        if (token) {
            //verifica e decodifica o token com o nosso segredo
            let payload = AuthMiddleware.lerToken(token);
            if (!payload) {
                return res.status(401).json({ msg: "Token inválido!" });
            }
            let idUsuario = payload.id;
            let repo = new UsuarioRepository();
            //utiliza o id do payload para encontrar o usuário no banco
            let usuarioEncontrado = await repo.obterPorId(idUsuario);
            if (usuarioEncontrado) {
                req.usuario = usuarioEncontrado;
                next();
            }
            else {
                return res.status(401).json({ msg: "Usuário não encontrado!" });
            }
        }
        else {
            return res.status(401).json({ msg: "Token inexistente!" });
        }
    }
}