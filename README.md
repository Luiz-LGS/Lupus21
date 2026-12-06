# Lupus21 — FIPP21

Plataforma de Blackjack multiplayer do trabalho da FIPP/Unoeste, com Next/React, Node/Express, MySQL, JWT, Swagger e Socket.IO.

## Estado desta integração

A cópia principal foi atualizada de `dc305a4` para `f89c00f` em 06/12/2026. Foram recebidos os commits `d0075ab` (CSS e tela de usuários) e `f89c00f` (layout finalizado).

O frontend do GitHub tinha o visual, mas login e telas administrativas ainda eram exemplos. O arquivo `Lupus21.zip` contém também backend, telas de salas e mesa, regras e testes. Essas partes foram integradas mantendo a home, o formulário de login e o painel do colega. O CSS das telas do ZIP fica limitado a `.jogo-area` em `frontend/app/jogo.css`.

O projeto de aula `ADS-PFS2`, extraído do 7z, foi usado como referência para Entity → Repository → Controller → Route, SQL com parâmetros, ApiClient, Context API e middleware de navegação. A organização dos turnos fica em `backend/services/mesaService.js`; as regras de pontuação e pagamento ficam em `backend/utils/regras21.js`.

As pastas `.referencias/` e `Lupus21/` são cópias locais e estão ignoradas pelo Git. Trabalhe em `backend/` e `frontend/` diretamente nesta raiz.

## Atualizar o código do colega

No terminal, na raiz deste repositório:

```powershell
git status
git fetch origin
git log --oneline HEAD..origin/main
git pull --ff-only origin main
```

`fetch` consulta o GitHub e atualiza as referências; `log` mostra os commits que faltam; `pull --ff-only` aplica os commits quando a atualização pode ser feita sem criar um merge.

Se houver alterações suas nos mesmos arquivos, salve seu trabalho em uma branch antes de atualizar:

```powershell
git switch -c minha-parte
git add backend frontend BancoCassino.sql sql README.md .gitignore
git diff --cached --stat
git commit -m "Integra salas, autenticacao e jogo multiplayer"
git fetch origin
git merge origin/main
```

Se aparecer conflito, resolva os arquivos indicados e conclua o merge. Não use `reset --hard` para atualizar. Não execute Git na pasta duplicada `Lupus21/`. Nenhum commit ou push desta integração foi feito automaticamente.

## Primeiros 30 minutos

Requer Node 20.12 ou superior e MySQL 8. As dependências foram instaladas durante a integração. Em outra máquina, use `npm.cmd ci` em cada pasta. No PowerShell, `npm.cmd` funciona mesmo quando a execução de `npm.ps1` está bloqueada.

### 1. Banco de dados

No MySQL Workbench, selecione o schema antes de executar qualquer SQL.

- **Banco novo:** execute `BancoCassino.sql`. Ele já inclui `tb_perfil`, os perfis 1 (Usuario) e 2 (Administrador), e a referência do usuário ao perfil.
- **Banco existente com perfil, como o das imagens:** execute `sql/migracao-jogo.sql`. Não execute `sql/adicionar-perfil.sql` novamente se `tb_usuario.per_id` já existir.
- **Banco existente sem perfil:** execute `sql/adicionar-perfil.sql` uma vez e depois `sql/migracao-jogo.sql`.

O modelo mantém as sete tabelas do professor, mais o perfil criado pelo grupo. O código de entrada da sala é o próprio `sal_id`: não há coluna `sal_codigo`. A extensão do jogo é o valor `Empatou` no ENUM de `tb_turno.tur_status`. Há também um índice único de e-mail para impedir cadastros duplicados. No banco existente, confira a consulta de duplicados antes de criar o índice e execute `ADD UNIQUE` apenas uma vez.

O banco da faculdade foi consultado e já tinha perfil, status `Empatou` e índice único de e-mail. Não foi necessário alterar a estrutura. O `backend/.env` local recebeu a configuração original do `database.js` e está ignorado pelo Git.

### 2. Backend

```powershell
cd backend
# Nesta máquina, o .env já está configurado. Em uma cópia nova:
Copy-Item .env.example .env
```

Preencha `DB_HOST`, `DB_NOME`, `DB_USUARIO`, `DB_SENHA` e `JWT_SEGREDO` em `.env`. Use um segredo aleatório; não publique o arquivo. Para gerar um valor:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
npm.cmd ci
npm.cmd start
```

API: http://localhost:5000 · Swagger: http://localhost:5000/docs.

### 3. Frontend, em outro terminal

```powershell
cd frontend
Copy-Item .env.example .env.local
npm.cmd ci
npm.cmd run dev
```

Abra http://localhost:3000. Use `localhost` nas duas aplicações para o cookie funcionar. Se mudar a porta ou o endereço, ajuste `FRONT_URL` no backend e `NEXT_PUBLIC_API_URL` no frontend.

### 4. Conferir uma partida

1. Crie duas contas, usando dois navegadores ou uma janela anônima para manter sessões distintas.
2. Crie uma sala na primeira conta e entre pelo código na segunda.
3. Abra a mesa nas duas contas. Se a rodada já começou antes da entrada do segundo participante na sala, ele espera a seguinte.
4. Aposte, peça carta e pare. Confira a vez de cada um, a carta oculta do dealer, resultados e saldos nos dois navegadores.
5. Confira no banco os registros de `tb_rodada`, `tb_aposta`, `tb_turno` e `tb_carta`.

Para visualizar a área administrativa, cadastre uma conta e altere **somente a conta escolhida** para `per_id = 2` no Workbench. A conta comum acessa salas e mesa; o administrador também acessa `/admin` e `/admin/usuarios`. A listagem administrativa usa os usuários reais da API; não há CRUD administrativo de contas solicitado no enunciado.

## Funcionalidades e regras

- Área pública: página institucional, cadastro, login e regras.
- Área restrita: criar/listar salas, entrar por código, consultar participantes, abrir mesa e sair da sala.
- Cada participante novo começa com 1000; reentrar na mesma sala mantém o saldo anterior.
- Só aposta quem tem saldo maior que 10. A aposta mínima é 10; a interface monta apostas inteiras com fichas.
- Cada rodada usa um novo baralho da [Deck of Cards API](https://deckofcardsapi.com/).
- Duas cartas iniciais por jogador; uma carta do dealer fica oculta inclusive nos dados transmitidos ao navegador.
- Ás vale 1 ou 11; figuras valem 10. Hit, Stand, estouro, turnos em ordem e dealer automático até 17.
- Vitória paga 1:1; blackjack natural paga 3:2; empate devolve a aposta. O saldo é atualizado pela diferença entre pagamento e aposta.
- Quem entra na sala depois do início da rodada espera a seguinte, inclusive durante a fase de apostas.
- Fechar a aba após a distribuição não cancela a aposta; quando todos desconectam, os jogadores param e o dealer resolve a rodada.
- Limite de seis participantes, 30 segundos para apostar e 30 segundos por vez são decisões da implementação do ZIP, não exigências do professor. Os tempos ficam no `.env`.

## API e eventos

REST: `POST /cadastrar`, `POST /login`, `GET /login/cookie`, `POST /login/logout`, `GET /usuario` (administrador), `GET /sala`, `POST /sala`, `POST /sala/entrar {codigo}`, `GET /sala/:id`, `POST /sala/:id/sair`.

Socket.IO: `mesa:entrar {salaId}`, `mesa:apostar {valor}`, `mesa:pedir`, `mesa:parar`, `mesa:sair`. As respostas usam `{ok, dados|msg}` e o servidor transmite `mesa:estado` a cada mudança. O JWT autentica a conexão e o serviço confere a participação na sala.

O `proxy.js` verifica a presença do cookie nas rotas privadas. O Context API confirma a sessão no backend, que valida assinatura, validade e usuário atual do JWT. O perfil é consultado no banco. Senhas são armazenadas com scrypt; contas antigas com senha em texto são atualizadas após um login válido.

## Verificação e limites

```powershell
cd backend
npm.cmd test
# Em outro terminal, dentro de frontend:
npm.cmd run build
```

Os 27 testes automáticos usam banco e baralho simulados. Cobrem pontuação, pagamentos, turnos, cartas ocultas, entrada tardia, desconexão, cadastro/login via HTTP, hash, cookie, JWT e acesso por perfil. O build de produção do Next também passou.

Também passou uma rodada com duas contas temporárias, MySQL da faculdade, Socket.IO real e a API real do baralho. Foram conferidos os registros e saldos; os dados temporários foram removidos. Para repetir: `npm.cmd run test:integracao` dentro de `backend` (cria e remove seus próprios registros de teste). A navegação visual em dois navegadores ainda deve ser conferida pelo grupo.

O fluxo das mesas fica em memória em um único processo Node; o histórico fica no MySQL. Reiniciar o servidor encerra rodadas pendentes, sem restaurar turnos em andamento. Não execute múltiplas instâncias do backend para a mesma base. Saldos, resultados dos turnos e encerramento da rodada são gravados juntos numa transação MySQL, usando uma única conexão. Se o banco falhar, o pagamento é desfeito; o bloqueio da rodada impede liquidá-la duas vezes.

## Problemas comuns

- **Erro de conexão com banco:** confira as quatro variáveis `DB_*`, schema e disponibilidade do MySQL.
- **Coluna/perfil ou status ausente:** confira a seção de migração acima.
- **Login não permanece:** use o mesmo hostname (`localhost`) e confira CORS/`FRONT_URL`.
- **Mesa sem cartas:** confira a conexão com a Deck of Cards API e o console do backend.
- **`pull` recusado:** confira `git status`; salve suas alterações antes de atualizar.

Credenciais que estavam no código antigo continuam no histórico do repositório. O responsável pelo banco deve trocar esses valores.
