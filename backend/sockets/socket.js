import config from '../utils/config.js';
import AuthMiddleware from '../middlewares/authMiddleware.js';
import UsuarioRepository from '../repositories/usuarioRepository.js';
import mesaService from '../services/mesaInstancia.js';
import { ErroMesa } from '../services/mesaService.js';

// =====================================================================
// [FEITO] sockets/socket.js
// O arquivo ja existia so com o esqueleto (console.log + disconnect vazio). Agora:
//   1. autentica a conexao com o MESMO JWT do cookie (requisito: validar tambem o WebSocket);
//   2. recebe as acoes do jogador (entrar na mesa, apostar, pedir, parar);
//   3. liga o motor do jogo (MesaService) ao Socket.IO: tudo que a mesa quer transmitir
//      sai para todos os jogadores daquela sala em tempo real.
//
// EVENTOS  cliente -> servidor (todos respondem com o callback { ok, dados | msg }):
//   mesa:entrar  { salaId }   abre a mesa (se for o 1o jogador, o jogo comeca)
//   mesa:apostar { valor }
//   mesa:pedir                (Hit)
//   mesa:parar                (Stand)
//   mesa:sair                 so fecha a mesa (NAO sai da sala; isso e a rota REST POST /sala/:id/sair)
// EVENTO   servidor -> clientes:
//   mesa:estado  { ...foto completa da mesa... }  enviado a cada mudanca
// =====================================================================

// Le um cookie do cabecalho "Cookie" da conexao (o Socket.IO nao tem o cookie-parser do Express).
function lerCookie(cabecalho, nome) {
    if (!cabecalho) return null;
    for (const parte of cabecalho.split(';')) {
        const i = parte.indexOf('=');
        if (i < 0) continue;
        if (parte.slice(0, i).trim() === nome) {
            try {
                return decodeURIComponent(parte.slice(i + 1).trim());
            } catch {
                return null;
            }
        }
    }
    return null;
}

// Executa a acao e responde pelo callback do cliente. Erros do jogo ("nao e a sua vez") vao
// como mensagem; erros inesperados viram uma mensagem generica (detalhe so no log).
function executar(ack, acao) {
    Promise.resolve().then(acao).then(
        (dados) => { if (typeof ack === 'function') ack({ ok: true, dados }); },
        (erro) => {
            if (!(erro instanceof ErroMesa)) console.error('[socket] erro inesperado:', erro);
            if (typeof ack === 'function') {
                ack({ ok: false, msg: erro instanceof ErroMesa ? erro.message : 'Erro interno no servidor.' });
            }
        }
    );
}

export default function socketInit(io) {

    // Tudo que a mesa quer transmitir vira um "emit" para o canal da sala.
    mesaService.definirEmissor((salaId, evento, dados) => {
        io.to(`sala:${salaId}`).emit(evento, dados);
    });

    const repoUsuario = new UsuarioRepository();

    // Middleware do Socket.IO: roda UMA vez na conexao. Sem JWT valido, nao conecta.
    io.use(async (socket, next) => {
        try {
            let token = lerCookie(socket.handshake.headers.cookie, config.nomeCookie);
            let payload = AuthMiddleware.lerToken(token);
            if (!payload) return next(new Error('nao autenticado'));
            let usuario = await repoUsuario.obterPorId(payload.id);
            if (!usuario) return next(new Error('nao autenticado'));
            socket.data.usuario = usuario;
            next();
        } catch (erro) {
            console.error('[socket] erro na autenticacao:', erro.code || erro.name);
            next(new Error('erro interno'));
        }
    });

    io.on('connection', (socket) => {
        const usuario = socket.data.usuario;

        // Sai do canal da mesa e avisa o motor (ex.: o jogador trocou de pagina ou fechou a aba).
        async function fecharMesa() {
            const salaId = socket.data.salaId;
            if (!salaId) return;
            socket.data.salaId = null;
            socket.leave(`sala:${salaId}`);
            await mesaService.desconectar(salaId, usuario.id);
        }

        socket.on('mesa:entrar', (dados, ack) => executar(ack, async () => {
            const salaId = Number(dados?.salaId);
            if (socket.data.salaId === salaId) {
                return mesaService.estadoDa(salaId);        // ja esta nessa mesa: so reenvia a foto
            }
            if (socket.data.salaId) {
                await fecharMesa();                         // estava em outra mesa
            }
            // entra no canal ANTES de chamar o motor para nao perder nenhuma transmissao
            try {
                const estado = await mesaService.conectar(salaId, usuario);
                await socket.join(`sala:${salaId}`);
                socket.data.salaId = salaId;
                return estado;
            } catch (erro) {
                socket.leave(`sala:${salaId}`);
                throw erro;
            }
        }));

        socket.on('mesa:apostar', (dados, ack) => executar(ack, async () => {
            await mesaService.apostar(socket.data.salaId, usuario.id, Number(dados?.valor));
        }));

        socket.on('mesa:pedir', (dados, ack) => executar(ack, async () => {
            await mesaService.pedir(socket.data.salaId, usuario.id);
        }));

        socket.on('mesa:parar', (dados, ack) => executar(ack, async () => {
            await mesaService.parar(socket.data.salaId, usuario.id);
        }));

        socket.on('mesa:sair', (dados, ack) => executar(ack, fecharMesa));

        socket.on('disconnect', () => {
            fecharMesa().catch((erro) => console.error('[socket] erro ao desconectar:', erro));
        });
    });
}
