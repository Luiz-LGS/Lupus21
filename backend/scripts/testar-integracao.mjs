// Teste opcional em um schema de TESTE: usa contas e sala temporarias.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import http from 'node:http';
import express from 'express';
import cookieParser from 'cookie-parser';
import { Server } from 'socket.io';
import { io as cliente } from 'socket.io-client';
import LoginRouter from '../routes/loginRoute.js';
import CadastroRouter from '../routes/cadastroRoute.js';
import SalaRouter from '../routes/salaRoute.js';
import socketInit from '../sockets/socket.js';
import Database from '../utils/database.js';
import config from '../utils/config.js';
import RodadaRepository from '../repositories/rodadaRepository.js';
import verificarBanco from '../utils/verificarBanco.js';

config.jogo.pausaResultadoMs = 60000;
config.jogo.tempoApostaMs = 30000;
config.jogo.atrasoDealerMs = 0;
await verificarBanco();
const app = express();
app.use(express.json(), cookieParser());
app.use('/login', LoginRouter);
app.use('/cadastrar', CadastroRouter);
app.use('/sala', SalaRouter);
const server = http.createServer(app);
const io = new Server(server);
socketInit(io);
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}`;
const banco = new Database();
const contas = [], sockets = [];
let salaId, estado;
const senha = randomBytes(18).toString('hex');
const sufixo = randomBytes(8).toString('hex');
const chamar = async (rota, body, cookie) => {
    const r = await fetch(url + rota, {
        method: body ? 'POST' : 'GET', headers: { 'Content-Type':'application/json', ...(cookie ? {cookie} : {}) },
        body: body ? JSON.stringify(body) : undefined
    });
    const dados = await r.json();
    assert.ok(r.ok, `${rota}: HTTP ${r.status} ${JSON.stringify(dados)}`);
    return { dados, cookie: r.headers.get('set-cookie')?.split(';')[0] };
};
const evento = (s, nome, dados) => new Promise((resolve, reject) => {
    s.timeout(30000).emit(nome, dados, (erro, r) => {
        if (erro) return reject(erro);
        if (!r.ok) return reject(new Error(r.msg));
        resolve(r.dados);
    });
});
try {
    for (let i = 1; i <= 2; i++) {
        const email = `teste-e2e-${sufixo}-${i}@example.invalid`;
        const {dados} = await chamar('/cadastrar', {nome:`Teste temporario ${i}`,email,senha});
        contas.push({id:dados.id,email});
        const login = await chamar('/login',{email,senha});
        contas[i-1].cookie = login.cookie;
    }
    const criar = await chamar('/sala',{nome:`Teste temporario ${sufixo}`},contas[0].cookie);
    salaId = criar.dados.id;
    assert.equal(criar.dados.codigo, String(salaId));
    // Duas requisicoes de entrada simultaneas da mesma conta nao duplicam participante.
    await Promise.all([
        chamar('/sala/entrar',{codigo:String(salaId)},contas[1].cookie),
        chamar('/sala/entrar',{codigo:String(salaId)},contas[1].cookie)
    ]);
    const lobby = await chamar(`/sala/${salaId}`,null,contas[0].cookie);
    assert.equal(lobby.dados.participantes.length,2);
    assert.ok(lobby.dados.participantes.every(p=>p.saldo===1000));
    for (const conta of contas) {
        const s = cliente(url,{transports:['websocket'],extraHeaders:{Cookie:conta.cookie},reconnection:false,timeout:10000});
        sockets.push(s);
        s.on('mesa:estado',e=>{estado=e;});
        await new Promise((resolve,reject)=>{s.on('connect',resolve);s.on('connect_error',reject);});
        estado = await evento(s,'mesa:entrar',{salaId});
    }
    const numeroRodada = estado.rodada;
    await assert.rejects(() => evento(sockets[0],'mesa:apostar',{valor:50,rodada:numeroRodada-1}), /rodada mudou/);
    await evento(sockets[0],'mesa:apostar',{valor:50,rodada:numeroRodada});
    await evento(sockets[1],'mesa:apostar',{valor:50,rodada:numeroRodada});
    if (estado.fase==='jogando') assert.deepEqual(estado.dealer.cartas[1],{oculta:true});
    for (let n=0; n<4 && estado.fase==='jogando'; n++) {
        const i = contas.findIndex(c=>c.id===estado.vez);
        assert.ok(i>=0);
        await evento(sockets[i],'mesa:parar',{rodada:numeroRodada});
    }
    assert.equal(estado.fase,'resultado');
    const [rodada] = await banco.ExecutaComando('select * from tb_rodada where sal_id = ? order by rod_id desc limit 1',[salaId]);
    assert.ok(rodada.rod_codigobaralho && rodada.rod_dtfim);
    const turnos = await banco.ExecutaComando('select * from tb_turno where rod_id = ?',[rodada.rod_id]);
    assert.equal(turnos.length,3);
    assert.equal(turnos.filter(t=>t.par_id===null).length,1);
    await assert.rejects(() => new RodadaRepository().liquidar(rodada.rod_id, [], null, 0, 'Ganhou'), /ja encerrada/);
    const cartas = await banco.ExecutaComando('select * from tb_carta where rod_id = ?',[rodada.rod_id]);
    assert.ok(cartas.length>=6);
    assert.ok(cartas.every(c=>c.car_visivel==='S'));
    for (const conta of contas) {
        const assento=estado.assentos.find(a=>a.usuarioId===conta.id);
        const [p]=await banco.ExecutaComando('select par_saldo from tb_participante where sal_id=? and usu_id=?',[salaId,conta.id]);
        assert.equal(Number(p.par_saldo),assento.saldo);
        assert.ok([950,1000,1050,1075].includes(assento.saldo));
    }
    const [antes] = await banco.ExecutaComando('select par_id, par_saldo from tb_participante where sal_id=? and usu_id=?',[salaId,contas[0].id]);
    await assert.rejects(() => banco.ExecutaTransacao(async cnn => {
        await cnn.query('update tb_participante set par_saldo=par_saldo+999 where par_id=?',[antes.par_id]);
        throw new Error('Falha simulada para conferir rollback');
    }), /Falha simulada/);
    const [depois] = await banco.ExecutaComando('select par_saldo from tb_participante where par_id=?',[antes.par_id]);
    assert.equal(depois.par_saldo,antes.par_saldo,'rollback desfaz a alteracao do saldo');
    // A saida REST deve retirar tambem a conexao do canal de eventos.
    let recebeuSaida = false;
    sockets[1].once('mesa:expulso', () => { recebeuSaida = true; });
    await chamar(`/sala/${salaId}/sair`,{},contas[1].cookie);
    const limite = Date.now() + 5000;
    while (!recebeuSaida && Date.now() < limite) await new Promise(r => setTimeout(r, 25));
    assert.ok(recebeuSaida, 'socket foi notificado da saida da sala');
    await assert.rejects(() => evento(sockets[1],'mesa:entrar',{salaId}), /nao e participante/);
    const [saida]=await banco.ExecutaComando('select par_dtsaida from tb_participante where sal_id=? and usu_id=?',[salaId,contas[1].id]);
    assert.ok(saida.par_dtsaida);
    console.log(JSON.stringify({ok:true,contas:2,websocketReal:true,mySQLReal:true,deckApiReal:true,rodadaConcluida:true,cartas:cartas.length}));
} finally {
    // Desativa os participantes antes de remover os registros temporarios.
    if (salaId) for (const c of contas) {
        try { await chamar(`/sala/${salaId}/sair`,{},c.cookie); } catch { /* ja saiu ou houve falha */ }
    }
    for(const s of sockets) s.disconnect();
    await new Promise(r=>io.close(r));
    try {
        await banco.ExecutaTransacao(async cnn=>{
            if(salaId) {
                for(const tabela of ['tb_carta','tb_turno','tb_aposta']) await cnn.query(`delete t from ${tabela} t inner join tb_rodada r on r.rod_id=t.rod_id where r.sal_id=?`,[salaId]);
                await cnn.query('delete from tb_rodada where sal_id=?',[salaId]);
                await cnn.query('delete from tb_participante where sal_id=?',[salaId]);
                await cnn.query('delete from tb_sala where sal_id=? and sal_nome=?',[salaId,`Teste temporario ${sufixo}`]);
            }
            for(const c of contas) await cnn.query('delete from tb_usuario where usu_id=? and usu_email=?',[c.id,c.email]);
        });
        console.log('Registros temporarios do teste removidos.');
    } finally { await banco.conexao.promise().end(); }
}
