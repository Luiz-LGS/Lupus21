import BotoesSobre from "./BotoesSobre";

// AREA PUBLICA - "Exibir uma pagina institucional sobre a plataforma FIPP21".
export const metadata = { title: "Sobre | Lúpus21" };

export default function Sobre() {
  return (
    <main className="container">
      <div className="barra"><h2>Sobre a plataforma FIPP21</h2></div>

      <div className="card" style={{ marginBottom: 16 }}>
        <p>
          A <b>FIPP21</b> é uma plataforma online para jogar 21 (Blackjack) com amigos, em tempo real.
          Cada pessoa cria a sua conta, abre uma sala ou entra em uma sala existente pelo código e
          joga contra o dealer, rodada após rodada, sem precisar instalar nada.
        </p>
        <p style={{ marginTop: 10 }}>
          O <b>Lúpus21</b> é a nossa versão da plataforma, desenvolvida como trabalho da disciplina
          de Programação Full Stack II do curso de Análise e Desenvolvimento de Sistemas da
          FIPP (Faculdade de Informática de Presidente Prudente, Unoeste).
        </p>
      </div>

      <h3>Como funciona</h3>
      <div className="grade" style={{ marginTop: 12 }}>
        <div className="card"><h3>1. Crie sua conta</h3><p>Cadastre-se com nome, e-mail e senha e faça o login.</p></div>
        <div className="card"><h3>2. Abra uma sala</h3><p>Crie uma sala nova e passe o código para os amigos, ou entre em uma sala com o código que recebeu.</p></div>
        <div className="card"><h3>3. Jogue</h3><p>Todos começam com 1000 de saldo. Aposte, peça carta ou pare e tente vencer o dealer sem passar de 21.</p></div>
        <div className="card"><h3>4. Em tempo real</h3><p>As cartas, as apostas e os resultados aparecem na hora para todos que estão na mesa.</p></div>
      </div>

      <h3 style={{ marginTop: 32 }}>Tecnologias</h3>
      <div className="grade" style={{ marginTop: 12 }}>
        <div className="card"><h3>Frontend</h3><p>Next.js e React, com Context API para o usuário logado e middleware para proteger as páginas.</p></div>
        <div className="card"><h3>Backend</h3><p>API RESTful em Node.js e Express, autenticação com JWT e documentação com Swagger.</p></div>
        <div className="card"><h3>Tempo real</h3><p>WebSocket (Socket.IO) para os eventos do jogo.</p></div>
        <div className="card"><h3>Baralho e dados</h3><p>Cartas da Deck of Cards API, com um baralho novo a cada rodada, e histórico salvo em MySQL.</p></div>
      </div>

      <h3 style={{ marginTop: 32 }}>Equipe</h3>
      <div className="card" style={{ marginTop: 12 }}>
        <p>Luiz Gustavo Sá, Lucas Aparecido, Edwyn Wylly, Fabio Paulo e Felipe Santos.</p>
      </div>

      <BotoesSobre />
    </main>
  );
}
