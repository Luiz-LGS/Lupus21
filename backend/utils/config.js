// Configuracoes do jogo, usadas pelas salas (salaController) e pela mesa (mesaService).
const config = {
    // nome do cookie que guarda o JWT
    nomeCookie: 'Lupus-21',

    jogo: {
        saldoInicial: 1000,     // "Todos os participantes devem comecar o jogo com 1000"
        saldoMinimo: 10,        // "Apenas participantes com saldo MAIOR que 10 podem jogar"
        apostaMinima: 10,
        maxJogadores: 6,        // limite de pessoas por sala (o baralho unico tem 52 cartas)
        tempoApostaMs: 30000,   // tempo para apostar
        tempoVezMs: 30000,      // tempo para pedir/parar
        pausaResultadoMs: 8000, // mostra o resultado antes da proxima rodada
        atrasoDealerMs: 900,    // pausa entre as cartas do dealer (so visual)
    },
};

export default config;
