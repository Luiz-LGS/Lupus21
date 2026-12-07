import express from 'express';
import LoginController from '../controllers/loginController.js';
import AuthMiddleware from '../middlewares/authMiddleware.js';

const router = express.Router();

let ctrl = new LoginController();
let auth = new AuthMiddleware();

// [AULA] GET /login/cookie existe igual no loginRouter do professor: o frontend (Context API)
// chama ao abrir o site para descobrir quem esta logado.
router.get("/cookie", auth.validar, (req, res) => {
    // #swagger.tags = ['Login']
    // #swagger.summary = "Retorna o usuario logado baseado no cookie"
    // #swagger.security = [{ "cookieAuth": [] }]
    ctrl.cookie(req, res);
});

router.post("/", (req, res) => {
    // #swagger.tags = ['Login']
    // #swagger.summary = "Valida o login e gera a autenticacao via JWT no cookie do navegador"
    /* #swagger.requestBody = {
        required: true,
        content: { "application/json": { schema: { type: "object",
            properties: { email: { type: "string", example: "ana@email.com" }, senha: { type: "string", example: "senha123" } } } } }
    } */
    ctrl.validar(req,res);
});

// [FEITO] Sair: apaga o cookie
router.post("/logout", (req, res) => {
    // #swagger.tags = ['Login']
    // #swagger.summary = "Encerra a sessao (apaga o cookie do JWT)"
    ctrl.logout(req, res);
});

export default router;
