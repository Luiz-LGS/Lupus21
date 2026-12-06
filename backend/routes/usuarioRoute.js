import express from "express";
import UsuarioController from "../controllers/usuarioController.js";
import AuthMiddleware from "../middlewares/authMiddleware.js";


const router = express.Router();

let ctrl = new UsuarioController();
let auth = new AuthMiddleware();

// [CORRIGIDO] Antes usava auth.validar, que nao validava nada. Agora a listagem de TODOS os
// usuarios so e permitida ao perfil Administrador (auth.validarAdmin).
router.get("/", auth.validarAdmin, (req,res) => {
    // #swagger.tags = ['Usuario']
    // #swagger.summary = "Lista todos os usuarios (somente administrador)"
    // #swagger.security = [{ "cookieAuth": [] }]
    ctrl.listar(req, res);
});



export default router;
