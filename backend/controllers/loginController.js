import AuthMiddleware from "../middlewares/authMiddleware.js";
import UsuarioRepository from "../repositories/usuarioRepository.js";
import config from "../utils/config.js";

// Opcoes do cookie do JWT. httpOnly = o JavaScript do navegador nao consegue ler o token (mais seguro).
const opcoesCookie = {
    httpOnly: true,
    sameSite: "lax",
    secure: config.producao,
    path: "/"
};

export default class LoginController {

    #repo;

    constructor(){
        this.#repo = new UsuarioRepository();
    }

    // [AULA] Igual ao loginController.cookie do professor: devolve o usuario do cookie.
    // O frontend chama isso ao abrir o site para saber quem esta logado (Context API).
    async cookie(req, res){
        return res.status(200).json(req.usuario);
    }

    async validar(req, res){
        try{
            let {email, senha} = req.body || {};

            if(typeof email !== "string" || typeof senha !== "string"){
                return res.status(400).json({msg: "Informe o e-mail e a senha."});
            }

            email = email.trim().toLowerCase();

            if(!email || !senha.trim()){
                return res.status(400).json({msg: "Preencha o e-mail e a senha."});
            }

            if(email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
                return res.status(400).json({msg: "Informe um e-mail valido com ate 100 caracteres."});
            }

            if(senha.length > 200){
                return res.status(400).json({msg: "A senha deve ter no maximo 200 caracteres."});
            }

            let usuario = await this.#repo.obterPorEmailSenha(email, senha);

            if(!usuario){
                return res.status(401).json({msg: "E-mail ou senha incorretos."});
            }

            let middleware = new AuthMiddleware();
            let token = middleware.gerarJWT(usuario.id, usuario.nome, usuario.email, usuario.perfil.id);
            // [CORRIGIDO] antes estava "res.cokkie" (erro de digitacao), agora e res.cookie
            res.cookie(config.nomeCookie, token, { ...opcoesCookie, maxAge: 10 * 60 * 60 * 1000 });
            // [AULA] devolve token + usuario (o frontend usa o usuario para o Context)
            return res.status(200).json({token: token, usuario: usuario});
        }
        catch(erro){
            console.error("Erro ao realizar login:", erro.code || erro.name);
            return res.status(500).json({msg: "Erro interno no servidor."});
        }
    }

    // [FEITO] Sair do sistema: apaga o cookie do JWT. Como o cookie e httpOnly, so o servidor consegue apagar.
    async logout(req, res){
        res.clearCookie(config.nomeCookie, opcoesCookie);
        return res.status(200).json({msg: "Sessao encerrada."});
    }
}
