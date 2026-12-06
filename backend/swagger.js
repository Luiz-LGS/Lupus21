import swaggerAutogen from "swagger-autogen";

const doc = {
  info: {
    title: 'API para a Lúpus21',
    description: 'API REST da plataforma de Blackjack (21). O jogo em tempo real usa WebSocket (Socket.IO), documentado no README.'
  },
  host: 'localhost:5000',
  // [FEITO] Documenta como a autenticacao funciona: o JWT vai no cookie "Lupus-21".
  // Faca POST /login primeiro; depois o navegador envia o cookie nas outras rotas.
  components: {
    securitySchemes: {
      cookieAuth: { type: 'apiKey', in: 'cookie', name: 'Lupus-21' }
    }
  }
};


const outputFile = './swagger-output.json';
const routes = ['./server.js'];

swaggerAutogen({openapi: '3.0.0'})(outputFile, routes, doc).then(async () => {
  if (!process.argv.includes('--somente-docs')) await import("./server.js");
});
