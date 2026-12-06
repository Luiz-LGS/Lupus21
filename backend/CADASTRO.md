# API de cadastro

Implementacao em routes, controller, repository e entity, sem alteracoes nas telas.

`POST /cadastrar`, com `Content-Type: application/json`:

```json
{ "nome": "Felipe", "email": "felipe@example.com", "senha": "exemplo123" }
```

- Nome e e-mail: obrigatorios, ate 100 caracteres.
- Senha: entre 6 e 200 caracteres; confirmacao fica no frontend.
- Retorno 201: `{ "id": 1, "nome": "Felipe", "email": "felipe@example.com" }`.
- Retorno 400: dados invalidos; 409: e-mail cadastrado; 500: falha interna. Erros usam `{ "msg": "..." }`.
- Senhas novas sao armazenadas com scrypt e salt, utilizando o modulo nativo do Node.
- O login existente verifica o hash. Contas antigas em texto simples sao migradas ao autenticar corretamente.
- Entidades de usuario nao serializam senha, inclusive na listagem existente.

Execute `npm.cmd test` para os testes isolados, incluindo `tests/autenticacao.test.js`. Use `npm.cmd run test:integracao` para testar com contas temporarias no MySQL configurado.

O indice unico uq_usuario_email impede cadastros simultaneos com o mesmo e-mail. O BancoCassino.sql e sql/migracao-jogo.sql incluem esse indice; ele ja foi encontrado no banco da faculdade.

O cadastro esta integrado ao frontend, ao login e a protecao JWT. Configuracao local em backend/.env; instrucoes completas no README da raiz.
