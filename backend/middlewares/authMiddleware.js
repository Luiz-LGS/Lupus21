import jwt from 'jsonwebtoken';
import UsuarioRepository from '../repositories/usuarioRepository.js';
import config from '../utils/config.js';

// =====================================================================
// [AULA] Middleware de autenticacao JWT, no mesmo formato do
// autenticacaoMiddleware.js do professor (gerarJWT + validar lendo o token do cookie).
// Requisito: "Middleware para validar as requisicoes (JWT)".
//
// [CORRIGIDO] No codigo do grupo o metodo validar() so chamava next() e todo o resto estava
// comentado, ou seja, NENHUMA rota estava protegida. Agora ele:
//   1. le o token do cookie "Lupus-21";
//   2. verifica a assinatura (tratando token invalido/expirado, que antes derrubaria o servidor);
//   3. busca o usuario no banco e coloca em req.usuario para os controllers usarem.
// [CORRIGIDO] O segredo do JWT nao fica mais escrito aqui: vem do .env (utils/config.js).
// =====================================================================

// Funcao unica que faz a validacao. As duas "versoes" (usuario logado / administrador) usam ela.
async function autenticar(req, res, next) {
    try {
        let token = req.cookies?.[config.nomeCookie];
        //token precisa existir nos cookies da requisicao!
        if (!token) {
            return res.status(401).json({ msg: "Token inexistente!" });
        }

        let payload = AuthMiddleware.lerToken(token);
        if (!payload) {
            return res.status(401).json({ msg: "Token invalido ou expirado!" });
        }

        //utilizando o id do usuario que veio no token, verificamos se ele ainda existe no banco
        let repo = new UsuarioRepository();
        let usuarioEncontrado = await repo.obterPorId(payload.id);
        if (!usuarioEncontrado) {
            return res.status(401).json({ msg: "Usuario do token nao encontrado!" });
        }

        req.usuario = usuarioEncontrado;
        next();
    } catch (erro) {
        console.error("Erro no middleware de autenticacao:", erro.code || erro.name);
        return res.status(500).json({ msg: "Erro interno no servidor." });
    }
}

export default class AuthMiddleware {

    // Gera o token. O perfil entra no payload, igual ao exemplo do professor (perfilId).
    gerarJWT(id, nome, email, perfilId) {
        let token = jwt.sign({ id, nome, email, perfilId }, config.jwtSegredo, { expiresIn: "10h" })
        return token;
    }

    // [FEITO] Metodo estatico: o WebSocket (sockets/socket.js) tambem precisa validar o mesmo token.
    // Retorna o payload ou null (nunca lanca erro).
    static lerToken(token) {
        try {
            return jwt.verify(token, config.jwtSegredo);
        } catch {
            return null;
        }
    }

    // Usado nas rotas: router.get("/", auth.validar, ...)  (sem "this", como na aula)
    async validar(req, res, next) {
        return autenticar(req, res, next);
    }

    // [FEITO] Rotas so do perfil Administrador (per_id = 2), ex.: listar todos os usuarios.
    async validarAdmin(req, res, next) {
        return autenticar(req, res, () => {
            if (req.usuario.administrador) {
                return next();
            }
            return res.status(403).json({ msg: "Acesso restrito ao administrador." });
        });
    }

}
