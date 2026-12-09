'use client'

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import Carta from './Carta';
import './mesa.css';

const FICHAS = [10, 25, 50, 100];
const numero = valor => Number(valor ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const FASES = { aguardando: 'Aguardando', apostando: 'Apostas', jogando: 'Em andamento', dealer: 'Vez do dealer', resultado: 'Resultado' };

// O servidor guarda o total. Para outras pessoas, montamos uma pilha equivalente.
function fichasDoTotal(total) {
    const quantidades = {};
    let restante = total;
    // Separe o 25 antes: 30 precisa de tres fichas de 10, e 65 de 25 + quatro de 10.
    if (restante % 10 === 5 && restante >= 25) {
        quantidades[25] = 1;
        restante -= 25;
    }
    for (const valor of [100, 50, 10]) {
        quantidades[valor] = Math.floor(restante / valor);
        restante %= valor;
    }
    return quantidades;
}

function PilhaFichas({ total, fichas, confirmada }) {
    const quantidades = fichas
        ? fichas.reduce((grupos, valor) => ({ ...grupos, [valor]: (grupos[valor] || 0) + 1 }), {})
        : fichasDoTotal(total);
    return <div className="mesa-aposta com-fichas" aria-label={`${numero(total)} fichas, aposta ${confirmada ? 'confirmada' : 'selecionada'}`}>
        <div className="mesa-pilhas" aria-hidden="true">
            {FICHAS.filter(valor => quantidades[valor] > 0).map(valor => <div key={valor} className="mesa-pilha-grupo">
                <div className="mesa-pilha">
                    {Array.from({ length: Math.min(quantidades[valor], 4) }, (_, i) => <span key={i} className={`mesa-ficha-visual ficha-${valor}`} style={{ bottom: i * 5, zIndex: i }}><b>{valor}</b></span>)}
                </div>
                {quantidades[valor] > 1 && <span className="mesa-pilha-quantidade">×{quantidades[valor]}</span>}
            </div>)}
        </div>
        <span className={`mesa-aposta-total ${confirmada ? 'confirmada' : ''}`}><strong>{numero(total)}</strong><span>{confirmada ? '✓ Confirmada' : 'Selecionada'}</span></span>
    </div>;
}

function situacao(jogador, vez, fase) {
    if (jogador.resultado) return { ganhou: 'Ganhou', perdeu: 'Perdeu', estourou: 'Estourou', empatou: 'Empate', blackjack: 'Blackjack' }[jogador.resultado];
    if (jogador.saiu) return 'Saiu da sala';
    if (!jogador.online) return 'Offline';
    if (vez === jogador.usuarioId) return 'Sua vez';
    if (jogador.status === 'estourou') return 'Estourou';
    if (jogador.status === 'blackjack') return 'Blackjack';
    if (jogador.status === 'parou') return 'Parou';
    if (!jogador.elegivel && !jogador.naRodada) return 'Sem saldo';
    if (jogador.aguardaProxima || (!jogador.naRodada && fase !== 'apostando')) return 'Na próxima';
    if (jogador.naRodada && fase === 'apostando') return 'Apostou';
    return fase === 'apostando' ? 'Apostando' : 'Aguardando';
}

// Apenas apresentacao: regras, pontuacoes e resultados sao enviados pelo servidor.
export default function MesaJogo({ estado, usuario, conectado, restante, aposta, setAposta, apostar, pedir, parar }) {
    const logRef = useRef(null);
    const [fichasSelecionadas, setFichasSelecionadas] = useState([]);
    useEffect(() => { setFichasSelecionadas([]); }, [estado.rodada]);
    const totalFichas = fichasSelecionadas.reduce((total, valor) => total + valor, 0);
    function adicionarFicha(valor) {
        setFichasSelecionadas(atuais => totalFichas === aposta ? [...atuais, valor] : [valor]);
        setAposta(aposta + valor);
    }
    function limparAposta() {
        setFichasSelecionadas([]);
        setAposta(0);
    }
    const ultimaAcaoId = estado.log.at(-1)?.id;
    useEffect(() => {
        const log = logRef.current;
        if (log) log.scrollTop = log.scrollHeight;
    }, [ultimaAcaoId]);

    const eu = estado.assentos.find(a => a.usuarioId === usuario.id);
    // O jogador local fica no centro do arco; a ordem dos turnos continua no servidor.
    const outros = estado.assentos.filter(a => a.usuarioId !== usuario.id);
    const meio = Math.floor(outros.length / 2);
    const assentos = eu ? [...outros.slice(0, meio), eu, ...outros.slice(meio)] : estado.assentos;
    const minhaVez = estado.vez === usuario.id && eu?.status === 'jogando';
    const podeApostar = estado.fase === 'apostando' && eu?.elegivel && !eu.aguardaProxima && !eu.naRodada;
    const nomeDaVez = estado.assentos.find(a => a.usuarioId === estado.vez)?.nome;
    const resultado = eu?.resultado;
    let mensagem = 'Aguardando jogadores com saldo maior que ' + estado.limites.saldoMinimo + '.';
    if (eu?.aguardaProxima) mensagem = 'Você entrou durante a rodada. Joga na próxima!';
    else if (estado.fase === 'apostando') mensagem = eu?.naRodada ? 'Aposta confirmada. Aguardando os outros jogadores.' : eu?.elegivel ? 'A mesa está aberta. Faça sua aposta!' : 'Saldo insuficiente para jogar esta rodada.';
    else if (estado.fase === 'jogando') mensagem = minhaVez ? 'Sua vez de jogar. Pedir carta ou parar?' : nomeDaVez ? `Vez de ${nomeDaVez}. Acompanhe a mesa.` : 'Rodada em andamento.';
    else if (estado.fase === 'dealer') mensagem = 'O dealer está jogando.';
    else if (estado.fase === 'resultado') mensagem = resultado === 'blackjack' ? 'Blackjack! Uma mão para comemorar.' : resultado === 'ganhou' ? 'Você venceu o dealer!' : resultado === 'empatou' ? 'Empate. Sua aposta foi devolvida.' : resultado === 'estourou' ? 'Você passou de 21.' : resultado === 'perdeu' ? 'O dealer venceu esta rodada.' : 'Rodada encerrada.';

    return <main className="mesa-pagina">
        <header className="mesa-cabecalho">
            <div className="mesa-titulo">
                <span className="mesa-sobrancelha">SALA DE BLACKJACK</span>
                <div><h1>{estado.sala.nome}</h1><span className="mesa-codigo">#{estado.sala.codigo}</span></div>
                <span className="mesa-lotacao">{estado.assentos.filter(a => !a.saiu).length}/6 jogadores</span>
            </div>
            <div className="mesa-indicadores">
                <span className={`mesa-fase fase-${estado.fase}`}><i />Rodada {estado.rodada} · {FASES[estado.fase]}</span>
                {restante !== null && <span className={`mesa-tempo ${restante <= 5 ? 'urgente' : ''}`} aria-label={`${restante} segundos restantes`}>◷ {restante}s</span>}
                <Link href={`/salas/${estado.sala.id}`} className="mesa-botao mesa-sair">← Sair da mesa</Link>
            </div>
        </header>

        {!conectado && <div className="mesa-desconectada" role="status">Conexão perdida. Tentando reconectar…</div>}

        <div className="mesa-conteudo">
            <div className="mesa-principal">
                <section className="mesa-superficie" aria-label="Mesa de Blackjack">
                    <div className="mesa-regra"><span>Aposta mínima</span><strong>{numero(estado.limites.apostaMinima)} fichas</strong></div>
                    <div className="mesa-baralho" aria-hidden="true"><span />Baralho</div>
                    <div className="mesa-dealer">
                        <div className="mesa-bandeja" aria-hidden="true"><i /><i /><i /><i /><i /></div>
                        <h2>DEALER {estado.dealer.cartas.length > 0 && <span className="mesa-pontos">{estado.dealer.pontos}</span>}</h2>
                        <div className="mesa-cartas mesa-cartas-dealer">
                            {estado.dealer.cartas.map((c, i) => <Carta key={i} carta={c} />)}
                            {estado.dealer.cartas.length === 0 && <span className="mesa-cartas-vazias">Aguardando as apostas</span>}
                        </div>
                    </div>

                    <div className="mesa-marca" aria-hidden="true"><strong>LÚPUS<span>21</span></strong></div>
                    <p className={`mesa-mensagem ${minhaVez ? 'sua-vez' : ''}`} role="status">{mensagem}</p>

                    <div className={`mesa-assentos ${estado.assentos.length > 3 ? 'mesa-cheia' : ''}`} style={{ '--jogadores': Math.max(1, estado.assentos.length) }}>
                        {assentos.map(a => {
                            const vez = estado.vez === a.usuarioId;
                            const meu = a.usuarioId === usuario.id;
                            const status = vez && !meu && a.online ? 'Jogando' : situacao(a, estado.vez, estado.fase);
                            const iniciais = a.nome.trim().split(/\s+/).map(n => n[0]).slice(0, 2).join('').toUpperCase();
                            return <article key={a.usuarioId} className={`mesa-assento ${meu ? 'meu' : ''} ${vez ? 'na-vez' : ''} ${!a.online || a.saiu ? 'offline' : ''}`} aria-label={`${a.nome}${meu ? ', você' : ''}: ${status}`}>
                                {a.naRodada || (meu && podeApostar && aposta > 0)
                                    ? <PilhaFichas total={a.naRodada ? a.aposta : aposta} confirmada={a.naRodada}
                                        fichas={meu && totalFichas === (a.naRodada ? a.aposta : aposta) ? fichasSelecionadas : undefined} />
                                    : <div className="mesa-aposta" aria-label="Sem aposta"><span aria-hidden="true">—</span></div>}
                                <div className="mesa-cartas mesa-cartas-jogador">
                                    {a.cartas.map((c, i) => <Carta key={i} carta={c} />)}
                                    {a.cartas.length === 0 && <span className="mesa-sem-cartas">{a.aguardaProxima ? 'Na próxima rodada' : a.online ? 'Sem cartas ainda' : 'Fora da mesa'}</span>}
                                </div>
                                <div className={`mesa-identidade ${a.resultado ? `resultado-${a.resultado}` : ''}`}>
                                    <div className="mesa-avatar" aria-hidden="true">{iniciais}<i className={a.online && !a.saiu ? 'online' : ''} /></div>
                                    <div className="mesa-jogador-dados"><h3>{a.nome}{meu && <small> (você)</small>}</h3><span>{a.saiu ? 'Saiu da sala' : `${numero(a.saldo)} fichas`}</span></div>
                                    {a.cartas.length > 0 && <span className={`mesa-pontos ${a.pontos > 21 ? 'estourou' : ''}`} aria-label={`${a.pontos} pontos`}>{a.pontos}</span>}
                                    <div className="mesa-situacao"><span>{status}</span>{a.variacao !== null && a.variacao !== undefined && <strong>{a.variacao > 0 ? '+' : ''}{numero(a.variacao)}</strong>}</div>
                                </div>
                            </article>;
                        })}
                    </div>
                </section>

                <section className={`mesa-acoes ${resultado ? `resultado-${resultado}` : ''}`} aria-label="Suas ações">
                    <div className="mesa-resumo"><span>{estado.fase === 'resultado' ? 'RESULTADO DA RODADA' : 'SUA MÃO'}</span><strong>{estado.fase === 'resultado' ? mensagem : eu?.cartas.length ? `${eu.pontos} pontos` : podeApostar ? 'Escolha suas fichas' : 'Acompanhe a rodada'}</strong><small>{estado.fase === 'resultado' && restante !== null ? `Próxima rodada em ${restante}s` : `Saldo: ${numero(eu?.saldo)} fichas${eu?.naRodada ? ` · Aposta: ${numero(eu.aposta)}` : ''}`}</small></div>
                    {podeApostar && <div className="mesa-apostar">
                        <div className="mesa-fichas" aria-label="Adicionar fichas à aposta">{FICHAS.map(v => <button key={v} type="button" className={`mesa-ficha ficha-${v}`} disabled={!conectado || aposta + v > eu.saldo} onClick={() => adicionarFicha(v)} aria-label={`Adicionar ${v} fichas`}>{v}</button>)}</div>
                        <div className="mesa-confirmar"><span>Total <strong>{numero(aposta)}</strong></span><button className="mesa-botao" type="button" disabled={!conectado || aposta === 0} onClick={limparAposta}>Limpar</button><button className="mesa-botao mesa-primario" type="button" disabled={!conectado || aposta < estado.limites.apostaMinima} onClick={apostar}>Apostar</button></div>
                    </div>}
                    {minhaVez && <div className="mesa-jogadas"><button className="mesa-botao" type="button" disabled={!conectado} onClick={parar}>✋ Parar</button><button className="mesa-botao mesa-primario" type="button" disabled={!conectado} onClick={pedir}>♧ Pedir carta</button></div>}
                    {!podeApostar && !minhaVez && estado.fase !== 'resultado' && <span className="mesa-espera">{eu?.aguardaProxima ? 'Aguardando a próxima rodada' : estado.fase === 'apostando' && eu?.naRodada ? '✓ Aposta confirmada' : 'Acompanhe as jogadas acima'}</span>}
                </section>
            </div>

            <aside className="mesa-historico">
                <h2>Ações <span><i />AO VIVO</span></h2>
                <div className="log" ref={logRef} role="log" aria-label="Histórico das ações" aria-live="polite" aria-relevant="additions text">
                    {estado.log.length ? estado.log.map(l => <div key={l.id}>{l.texto}</div>) : <p>Aguardando a primeira ação…</p>}
                </div>
                <p className="mesa-log-nota">As últimas ações aparecem aqui.</p>
            </aside>
        </div>
    </main>;
}
