// [FEITO] AREA PUBLICA - resumo das regras do 21 (as mesmas do enunciado do professor).
export const metadata = { title: "Regras | Lúpus21" };

export default function Regras() {
  return (
    <main className="container">
      <div className="barra"><h2>Regras do 21</h2></div>
      <div className="grade" style={{ marginTop: 0 }}>
        <div className="card"><h3>Objetivo</h3><p>Fazer mais pontos que o dealer sem passar de 21. Cada jogador joga só contra o dealer.</p></div>
        <div className="card"><h3>Valor das cartas</h3><p>De 2 a 10 vale o número. Valete, Dama e Rei valem 10. O Ás vale 1 ou 11, do jeito que for melhor para você.</p></div>
        <div className="card"><h3>Início da rodada</h3><p>Todos apostam antes das cartas. Depois cada jogador recebe 2 cartas visíveis e o dealer recebe 2: uma virada para cima e outra oculta.</p></div>
        <div className="card"><h3>Sua vez</h3><p>Peça carta (Hit) quantas vezes quiser ou pare (Stand). Passou de 21? Você estoura e perde a aposta na hora.</p></div>
        <div className="card"><h3>O dealer</h3><p>Revela a carta oculta, pede carta com 16 ou menos e para com 17 ou mais. Ele não decide nada.</p></div>
        <div className="card"><h3>Pagamentos</h3><p>Vitória paga 1:1 (aposta 50 → recebe 100). Blackjack natural (Ás + carta de 10) paga 3:2 (50 → 125). Empate devolve a aposta.</p></div>
        <div className="card"><h3>Estouro</h3><p>Quem estoura perde mesmo que o dealer estoure depois. Se só o dealer estourar, todos que não estouraram vencem.</p></div>
        <div className="card"><h3>Saldo e entrada</h3><p>Todos começam com 1000 e só joga quem tem saldo maior que 10. Quem entra com a rodada em andamento joga na próxima.</p></div>
        <div className="card"><h3>Tempo</h3><p>Há um tempo para apostar e outro para jogar. Se o tempo da sua vez acabar, você para automaticamente.</p></div>
      </div>
    </main>
  );
}
