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
    return Promise.resolve().then(acao).then(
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
        const canal = `sala:${salaId}`;
        for (const id of io.sockets.adapter.rooms.get(canal) ?? []) {
            const socket = io.sockets.sockets.get(id);
            if (!socket) continue;
            if (!AuthMiddleware.lerToken(socket.data.token)) {
                socket.disconnect(true);
                continue;
            }
            const participante = dados.assentos.some(a => a.usuarioId === socket.data.usuario.id && !a.saiu);
            if (!participante) {
                socket.data.salaId = null;
                socket.leave(canal);
                socket.emit('mesa:expulso', { msg: 'Voce nao participa mais desta sala.' });
                continue;
            }
            socket.emit(evento, dados);
        }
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
            socket.data.token = token;
            next();
        } catch (erro) {
            console.error('[socket] erro na autenticacao:', erro.code || erro.name);
            next(new Error('erro interno'));
        }
    });

    io.on('connection', (socket) => {
        const usuario = socket.data.usuario;
        let fila = Promise.resolve();

        // Serializa os eventos da mesma conexao e valida a sessao a cada acao.
        function executarNaFila(dados, ack, acao) {
            if (typeof dados === 'function') ack = dados;
            fila = fila.then(() => executar(ack, async () => {
                if (!socket.connected || !AuthMiddleware.lerToken(socket.data.token)) {
                    throw new ErroMesa('Sessao invalida ou expirada.');
                }
                return acao();
            }));
        }

        // Sai do canal da mesa e avisa o motor (ex.: o jogador trocou de pagina ou fechou a aba).
        async function fecharMesa() {
            const salaId = socket.data.salaId;
            if (!salaId) return;
            socket.data.salaId = null;
            socket.leave(`sala:${salaId}`);
            await mesaService.desconectar(salaId, usuario.id);
        }

        socket.on('mesa:entrar', (dados, ack) => executarNaFila(dados, ack, async () => {
            const salaId = Number(dados?.salaId);
            if (socket.data.salaId === salaId) {
                const estado = mesaService.estadoDa(salaId);
                if (!estado?.assentos.some(a => a.usuarioId === usuario.id && !a.saiu)) {
                    await fecharMesa();
                    throw new ErroMesa('Voce nao e participante desta sala.');
                }
                return estado;
            }
            if (socket.data.salaId) {
                await fecharMesa();                         // estava em outra mesa
            }
            // Primeiro confere a participacao; so depois entra no canal.
            await mesaService.conectar(salaId, usuario);
            socket.data.salaId = salaId;
            try {
                if (!socket.connected) throw new ErroMesa('Conexao encerrada.');
                await socket.join(`sala:${salaId}`);
                const estado = mesaService.estadoDa(salaId);
                if (!estado?.assentos.some(a => a.usuarioId === usuario.id && !a.saiu)) {
                    throw new ErroMesa('Voce nao e participante desta sala.');
                }
                return estado;
            } catch (erro) {
                await fecharMesa();
                throw erro;
            }
        }));

        socket.on('mesa:apostar', (dados, ack) => executarNaFila(dados, ack, async () => {
            await mesaService.apostar(socket.data.salaId, usuario.id, Number(dados?.valor), dados?.rodada);
        }));

        socket.on('mesa:pedir', (dados, ack) => executarNaFila(dados, ack, async () => {
            await mesaService.pedir(socket.data.salaId, usuario.id, dados?.rodada);
        }));

        socket.on('mesa:parar', (dados, ack) => executarNaFila(dados, ack, async () => {
            await mesaService.parar(socket.data.salaId, usuario.id, dados?.rodada);
        }));

        socket.on('mesa:sair', (dados, ack) => executarNaFila(dados, ack, fecharMesa));

        socket.on('disconnect', () => {
            fila.then(fecharMesa).catch((erro) => console.error('[socket] erro ao desconectar:', erro));
        });
    });
}
