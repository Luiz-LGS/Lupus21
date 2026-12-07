import express from 'express';
import CadastroController from '../controllers/cadastroController.js';

const router = express.Router();

let ctrl = new CadastroController();

router.post("/", (req,res) => {
        // #swagger.tags = ['Usuario']
        // #swagger.summary = "Cadastrar Usuario (area publica)"
        /* #swagger.requestBody = {
            required: true,
            content: { "application/json": { schema: { type: "object",
                properties: { nome: { type: "string", example: "Ana" }, email: { type: "string", example: "ana@email.com" }, senha: { type: "string", example: "senha123" } } } } }
        } */

        ctrl.cadastrar(req,res);

});

export default router;
