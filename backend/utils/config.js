// =====================================================================
// [FEITO] utils/config.js  (arquivo novo)
// Centraliza TODAS as configuracoes do backend em um lugar so.
// Resolve o item do README: "Mover credenciais do banco e segredo JWT
// para variaveis de ambiente". Nada de senha/segredo escrito no codigo.
//
// Como usar: copie .env.example para .env e preencha. O .env fica no
// .gitignore, entao NAO vai para o GitHub.
// =====================================================================
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

// Carrega o arquivo backend/.env (recurso nativo do Node 20.12+, sem instalar dotenv).
// Se o arquivo nao existir, segue em frente e usa so as variaveis do sistema.
try {
    process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)));
} catch (erro) {
    if (erro.code !== 'ENOENT') throw erro;
}

const env = process.env;

// Segredo do JWT. Sem JWT_SEGREDO no .env geramos um aleatorio so para esta execucao
// (funciona, mas todo mundo precisa logar de novo quando o servidor reinicia).
let jwtSegredo = env.JWT_SEGREDO;
if (!jwtSegredo) {
    jwtSegredo = randomBytes(48).toString('hex');
    console.warn('[config] JWT_SEGREDO nao definido no .env: usando um segredo temporario.');
}

const config = {
    porta: Number(env.PORTA) || 5000,
    // origem do frontend (CORS do Express e do WebSocket)
    frontUrl: env.FRONT_URL || 'http://localhost:3000',
    producao: env.NODE_ENV === 'production',
    // nome do cookie que guarda o JWT (o mesmo que o grupo ja usava: "Lupus-21")
    nomeCookie: 'Lupus-21',
    jwtSegredo,

    // conexao MySQL (banco da turma: PFS2_<RA>)
    db: {
        host: env.DB_HOST,
        database: env.DB_NOME,
        user: env.DB_USUARIO,
        password: env.DB_SENHA,
    },

    // Regras do jogo. Os tempos podem ser mudados no .env sem mexer no codigo.
    jogo: {
        saldoInicial: 1000,          // "Todos os participantes devem comecar o jogo com 1000"
        saldoMinimo: 10,             // "Apenas participantes com saldo MAIOR que 10 podem jogar"
        apostaMinima: 10,
        maxJogadores: 6,             // limite de pessoas por sala (o baralho unico tem 52 cartas)
        tempoApostaMs: Number(env.TEMPO_APOSTA_MS) || 30000,       // tempo para apostar
        tempoVezMs: Number(env.TEMPO_VEZ_MS) || 30000,             // tempo para pedir/parar
        pausaResultadoMs: Number(env.PAUSA_RESULTADO_MS) || 8000,  // mostra o resultado antes da proxima rodada
        atrasoDealerMs: Number(env.ATRASO_DEALER_MS) || 900,       // pausa entre as cartas do dealer (so visual)
    },
};

export default config;
