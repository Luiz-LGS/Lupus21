import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import cookieParser from 'cookie-parser';
import Database from '../utils/database.js';
import LoginRouter from '../routes/loginRoute.js';
import CadastroRouter from '../routes/cadastroRoute.js';
import UsuarioRouter from '../routes/usuarioRoute.js';
import AuthMiddleware from '../middlewares/authMiddleware.js';

test('API: cadastro, login com hash, cookie, perfis e tokens invalidos', async t => {
    const usuarios = [];
    t.mock.method(Database.prototype, 'ExecutaComando', async (sql, valores) => {
        if (sql.includes('lower(usu_email)')) return usuarios.filter(u => u.usu_email === valores[0]);
        if (sql.includes('where usu_id')) return usuarios.filter(u => u.usu_id === valores[0]);
        if (sql === 'select * from tb_usuario') return usuarios;
        throw new Error('Consulta inesperada no teste: ' + sql);
    });
    t.mock.method(Database.prototype, 'ExecutaComandoLastInserted', async (sql, valores) => {
        assert.match(sql, /per_id\) values \(\?,\?,\?,1\)/);
        const id = usuarios.length + 1;
        usuarios.push({ usu_id: id, usu_nome: valores[0], usu_email: valores[1], usu_senha: valores[2], per_id: 1 });
        return id;
    });
    const app = express();
    app.use(express.json(), cookieParser());
    app.use('/login', LoginRouter);
    app.use('/cadastrar', CadastroRouter);
    app.use('/usuario', UsuarioRouter);
    const server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
    const url = `http://127.0.0.1:${server.address().port}`;
    const chamar = (rota, body, cookie) => fetch(url + rota, {
        method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(cookie ? {cookie} : {}) },
        body: body ? JSON.stringify(body) : undefined
    });
    assert.equal((await chamar('/usuario')).status, 401);
    assert.equal((await chamar('/login/cookie', null, 'Lupus-21=falso')).status, 401);
    assert.equal((await chamar('/cadastrar', {nome: 'Ana', email: 'ana@teste.com', senha: '123'})).status, 400);
    let r = await chamar('/cadastrar', {nome: 'Ana', email: 'ANA@teste.com', senha: 'segredo123', per_id: 2});
    assert.equal(r.status, 201);
    assert.equal(usuarios[0].per_id, 1, 'cadastro publico nao cria administrador');
    assert.match(usuarios[0].usu_senha, /^scrypt:/);
    assert.equal((await chamar('/cadastrar', {nome: 'Ana', email: 'ana@teste.com', senha: 'segredo123'})).status, 409);
    assert.equal((await chamar('/login', {email: 'ana@teste.com', senha: 'incorreta'})).status, 401);
    r = await chamar('/login', {email: 'ana@teste.com', senha: 'segredo123'});
    assert.equal(r.status, 200);
    assert.match(r.headers.get('set-cookie'), /HttpOnly/);
    const cookie = r.headers.get('set-cookie').split(';')[0];
    const login = await r.json();
    assert.equal(login.usuario.senha, undefined);
    assert.equal(login.usuario.perfil.id, 1);
    assert.equal((await chamar('/login/cookie', null, cookie)).status, 200);
    assert.equal((await chamar('/usuario', null, cookie)).status, 403);
    usuarios[0].per_id = 2;
    r = await chamar('/usuario', null, cookie);
    assert.equal(r.status, 200, 'perfil atual e lido no banco');
    assert.equal((await r.json())[0].senha, undefined);
    const jwt = new AuthMiddleware().gerarJWT(1, 'Ana', 'ana@teste.com', 2);
    assert.equal(AuthMiddleware.lerToken(jwt).id, 1);
    assert.equal(AuthMiddleware.lerToken(jwt + 'adulterado'), null);
    r = await chamar('/login/logout', {}, cookie);
    assert.equal(r.status, 200);
    assert.match(r.headers.get('set-cookie'), /Expires=Thu, 01 Jan 1970/);
});
