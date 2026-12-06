import http from 'node:http';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
// [FEITO] Socket.IO: biblioteca de WebSocket usada nos eventos do jogo (o sockets/socket.js do grupo ja usava io.on)
import { Server } from 'socket.io';

//importa o swagger-ui
import swaggerUi from 'swagger-ui-express';

//importar rotas
import LoginRouter from './routes/loginRoute.js';
import UsuarioRouter from './routes/usuarioRoute.js';
import CadastroRouter from './routes/cadastroRoute.js';
// [FEITO] rotas das salas (area restrita)
import SalaRouter from './routes/salaRoute.js';

import socketInit from './sockets/socket.js';
import RodadaRepository from './repositories/rodadaRepository.js';
import verificarBanco from './utils/verificarBanco.js';
import config from './utils/config.js';

const server = express();
server.use(express.json());
server.use(cookieParser());
// [CORRIGIDO] a origem do frontend vem do .env (FRONT_URL). credentials:true e obrigatorio
// para o navegador enviar/receber o cookie do JWT em requisicoes de outra porta (3000 -> 5000).
server.use(cors({origin: config.frontUrl, credentials: true}));

//gambiarra para usarmos o require e importar o output
import {createRequire} from 'module';
const require = createRequire(import.meta.url);
const outputJson = require("./swagger-output.json");

//definição da rota que irá expor a págna de documentaçã
server.use("/docs", swaggerUi.serve, swaggerUi.setup(outputJson));
server.use("/login", LoginRouter);
server.use("/usuario", UsuarioRouter);
server.use("/cadastrar", CadastroRouter);
server.use("/sala", SalaRouter);

// [FEITO] Para o WebSocket funcionar junto com o Express, o servidor HTTP e criado "na mao" e
// o Socket.IO se pendura nele. Antes era server.listen(5000) direto no Express.
const httpServer = http.createServer(server);
const io = new Server(httpServer, {
    cors: { origin: config.frontUrl, credentials: true },
    allowRequest: (req, callback) => {
        const origin = req.headers.origin;
        callback(null, !origin || origin === config.frontUrl);
    }
});
socketInit(io);

async function iniciar(){
    try {
        // O servidor so recebe jogadores depois da recuperacao das rodadas pendentes.
        await verificarBanco();
        await new RodadaRepository().encerrarPendentes();
        httpServer.listen(config.porta, function(){
            console.log(`servidor Funcionando na porta ${config.porta}`);
        });
    } catch (erro) {
        console.error('[banco] Nao foi possivel conectar/consultar o banco:', erro.code || erro.message);
        console.error('[banco] Confira DB_HOST, DB_NOME, DB_USUARIO e DB_SENHA no arquivo backend/.env');
        process.exit(1);
    }
}

iniciar();
