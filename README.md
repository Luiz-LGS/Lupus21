# Lupus21 — FIPP21

Plataforma de Blackjack (21) multiplayer do trabalho de Programação Full Stack II (FIPP/Unoeste), com Next/React, Node/Express, MySQL, JWT, Swagger e Socket.IO.

Equipe: Luiz Gustavo Sá, Lucas Aparecido, Edwyn Wylly, Fabio Paulo e Felipe Santos.

## Como rodar

Requer Node 20.12 ou superior. No PowerShell, use `npm.cmd` se a execução de `npm.ps1` estiver bloqueada.

### 1. Banco de dados

O backend já aponta para o MySQL da faculdade (configuração em `backend/utils/database.js`). Para usar um banco novo, execute `sql/BancoCassino.sql` no schema escolhido e ajuste o `database.js`.

### 2. Backend

```powershell
cd backend
npm.cmd install
npm.cmd start
```

API: http://localhost:5000 · Swagger: http://localhost:5000/docs

O `npm start` gera o `swagger-output.json` a partir das rotas e depois liga o servidor.

### 3. Frontend, em outro terminal

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Abra http://localhost:3000. Use `localhost` nas duas aplicações para o cookie do login funcionar. A API padrão é `http://localhost:5000`; para trocar, crie `frontend/.env.local` com `NEXT_PUBLIC_API_URL=<endereço>`.

### 4. Conferir uma partida

1. Crie duas contas, usando dois navegadores ou uma janela anônima.
2. Crie uma sala na primeira conta e entre pelo código na segunda. Ao criar ou entrar, o usuário vai direto para a mesa e o jogo começa.
3. Aposte, peça carta e pare. Confira a vez de cada um, a carta oculta do dealer, os resultados e os saldos nos dois navegadores.
4. Confira no banco os registros de `tb_rodada`, `tb_aposta`, `tb_turno` e `tb_carta`.

## Páginas

- **Área pública:** `/` (início), `/sobre` (página institucional da FIPP21), `/regras`, `/cadastro` e `/login`.
- **Área restrita** (pasta `frontend/app/(restrita)`): `/salas` (minhas salas e entrar por código), `/salas/nova`, `/salas/[id]` (lobby, com o código e os jogadores) e `/mesa/[id]` (o jogo).

A navegação é protegida em duas camadas: o `frontend/proxy.js` barra quem não tem o cookie do JWT, e o layout da área restrita confirma a sessão no backend pelo Context API (`frontend/app/context/userContext.jsx`).

## Regras implementadas

- Todo participante novo começa com 1000; sair e voltar para a mesma sala mantém o saldo anterior.
- Só aposta quem tem saldo maior que 10. A aposta mínima é 10.
- Quem entra na sala com uma rodada em andamento joga só na próxima.
- Cada rodada usa um baralho novo da [Deck of Cards API](https://deckofcardsapi.com/), guardado em `rod_codigobaralho`.
- Duas cartas visíveis para cada jogador. O dealer recebe uma visível e uma oculta, que não é enviada ao navegador até ser revelada.
- Ás vale 1 ou 11; figuras valem 10. Pedir carta (Hit), parar (Stand), estouro e turnos em ordem, um jogador por vez.
- O dealer pede carta com 16 ou menos e para com 17 ou mais. As cartas e o turno do dealer ficam com `par_id = null`.
- Vitória paga 1:1, blackjack natural paga 3:2, empate devolve a aposta. Quem estoura perde mesmo que o dealer estoure depois.
- Limite de 6 jogadores por sala, 30 segundos para apostar e 30 segundos por vez (se o tempo acabar, o jogador para automaticamente). Esses valores ficam em `backend/utils/config.js` e são decisões do grupo, não do enunciado.

As regras de pontuação e pagamento estão em `backend/utils/regras21.js`; o fluxo da mesa (apostas, turnos, dealer e resultado) está em `backend/services/mesaService.js`.

## API e eventos

REST: `POST /cadastrar`, `POST /login`, `GET /login/cookie`, `POST /login/logout`, `GET /sala`, `POST /sala`, `POST /sala/entrar {codigo}`, `GET /sala/:id`, `POST /sala/:id/sair`.

Socket.IO:
- Navegador → servidor: `mesa:entrar {salaId}`, `mesa:apostar {valor}`, `mesa:pedir`, `mesa:parar`, `mesa:sair`. As respostas usam `{ok, dados | msg}`.
- Servidor → navegador: `mesa:estado` (a situação completa da mesa, a cada mudança) e `mesa:expulso` (quando o usuário não participa mais da sala).

O JWT vai num cookie httpOnly (`Lupus-21`) e autentica tanto as rotas REST quanto a conexão do Socket.IO. Senhas são guardadas com hash scrypt.

## Limites conhecidos

O andamento das mesas fica em memória, em um único processo Node; o histórico fica no MySQL. Reiniciar o servidor encerra as rodadas pela metade. Não rode mais de uma instância do backend para o mesmo banco.

## Problemas comuns

- **Erro de conexão com o banco:** confira os dados em `backend/utils/database.js` e se o MySQL está acessível.
- **Login não permanece:** abra o frontend e o backend pelo mesmo hostname (`localhost`).
- **Mesa sem cartas:** confira se a Deck of Cards API está no ar e veja o console do backend.
