import express from 'express';
import SalaController from '../controllers/salaController.js';
import AuthMiddleware from '../middlewares/authMiddleware.js';

// [FEITO] routes/salaRoute.js (novo) - AREA RESTRITA: todas as rotas passam pelo middleware JWT
// (auth.validar), igual ao imovelRouter do professor.
const router = express.Router();

let ctrl = new SalaController();
let auth = new AuthMiddleware();

router.get("/", auth.validar, (req, res) => {
    // #swagger.tags = ['Sala']
    // #swagger.summary = "Lista as salas em que o usuario logado esta"
    // #swagger.security = [{ "cookieAuth": [] }]
    ctrl.listar(req, res);
});

router.post("/", auth.validar, (req, res) => {
    // #swagger.tags = ['Sala']
    // #swagger.summary = "Cria uma nova sala (o criador entra como participante com saldo 1000)"
    // #swagger.security = [{ "cookieAuth": [] }]
    /* #swagger.requestBody = {
        required: true,
        content: { "application/json": { schema: { type: "object",
            properties: { nome: { type: "string", example: "Alcateia Alfa" } } } } }
    } */
    ctrl.cadastrar(req, res);
});

// ATENCAO: "/entrar" precisa vir antes de "/:id" para o Express nao confundir "entrar" com um id.
router.post("/entrar", auth.validar, (req, res) => {
    // #swagger.tags = ['Sala']
    // #swagger.summary = "Entra em uma sala existente usando o codigo"
    // #swagger.security = [{ "cookieAuth": [] }]
    /* #swagger.requestBody = {
        required: true,
        content: { "application/json": { schema: { type: "object",
            properties: { codigo: { type: "string", example: "1" } } } } }
    } */
    ctrl.entrar(req, res);
});

router.get("/:id", auth.validar, (req, res) => {
    // #swagger.tags = ['Sala']
    // #swagger.summary = "Busca uma sala pelo ID, com a lista de participantes (so para quem participa)"
    // #swagger.security = [{ "cookieAuth": [] }]
    ctrl.obterPorId(req, res);
});

router.post("/:id/sair", auth.validar, (req, res) => {
    // #swagger.tags = ['Sala']
    // #swagger.summary = "Sai da sala"
    // #swagger.security = [{ "cookieAuth": [] }]
    ctrl.sair(req, res);
});

export default router;
