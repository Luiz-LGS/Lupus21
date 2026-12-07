import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import loginRouter from './routes/loginRoute.js';
import cadastroRouter from './routes/cadastroRoute.js';
import salaRouter from './routes/salaRoute.js';
//importa o socket.io (WebSocket do jogo)
import { Server } from 'socket.io';
import socketInit from './sockets/socket.js';
import RodadaRepository from './repositories/rodadaRepository.js';
//importa o swagger-ui
import swaggerUi from 'swagger-ui-express';
//gambiarra para usarmos o require e importar o output
import {createRequire} from 'module';
const require = createRequire(import.meta.url);
const outputJson = require("./swagger-output.json");

const server = express();

server.use(express.json());
server.use(cookieParser());
server.use(cors({origin: "http://localhost:3000", credentials: true}))
//definição da rota que irá expor a página de documentação
server.use("/docs", swaggerUi.serve, swaggerUi.setup(outputJson));
//Nossas rotas
server.use("/login", loginRouter);
server.use("/cadastrar", cadastroRouter);
server.use("/sala", salaRouter);

//encerra rodadas que ficaram pela metade antes de ligar o servidor
await new RodadaRepository().encerrarPendentes();

const httpServer = server.listen(5000, function() {
    console.log("servidor web em funcionamento!");
})

//o socket.io usa o mesmo servidor do express
const io = new Server(httpServer, {
    cors: {origin: "http://localhost:3000", credentials: true},
    //so aceita conexoes vindas do frontend
    allowRequest: (req, callback) => {
        const origin = req.headers.origin;
        callback(null, !origin || origin === "http://localhost:3000");
    }
});
socketInit(io);
