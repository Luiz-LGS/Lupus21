'use client'

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useContext, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { criarSocket } from "@/utils/socket";
import UsuarioContext from "../../../context/userContext";
import Carta from "../../../components/Carta";
import Carregando from "../../../components/Carregando";

// =====================================================================
// [FEITO] TELA DA MESA - "Implementar as regras do jogo 21" + "WebSocket (eventos do jogo)".
// Esta pagina NAO calcula nenhuma regra: ela so DESENHA a "foto" da mesa que o backend
// transmite no evento "mesa:estado" (veja backend/services/mesaService.js) e ENVIA as acoes
// do jogador. Assim ninguem consegue trapacear mexendo no navegador.
//
//   navegador -> servidor : mesa:entrar { salaId } | mesa:apostar { valor } | mesa:pedir | mesa:parar
//   servidor -> navegador : mesa:estado { fase, vez, prazo, dealer, assentos, log, ... }
//
// fase: aguardando -> apostando -> jogando -> dealer -> resultado -> (nova rodada) apostando...
// =====================================================================

const FICHAS = [10, 25, 50, 100];

export default function Mesa() {

    const { id } = useParams();
    const router = useRouter();
    const { usuario } = useContext(UsuarioContext);

    const [estado, setEstado] = useState(null);
    const [conectado, setConectado] = useState(false);
    const [aposta, setAposta] = useState(0);          // valor que o jogador esta montando com as fichas
    const [restante, setRestante] = useState(null);   // segundos que faltam na fase atual
    const socketRef = useRef(null);
    const logRef = useRef(null);
    const recebidoEm = useRef(0);                     // quando a ultima foto chegou (relogio local)

    // Acompanha a ultima acao rolando somente o historico, sem mover a pagina.
    // O id muda mesmo quando a lista atinge o limite de mensagens.
    const ultimaAcaoId = estado?.log?.at(-1)?.id;
    useEffect(() => {
        const log = logRef.current;
        if (log) log.scrollTop = log.scrollHeight;
    }, [ultimaAcaoId]);

    // ---------------------------------------------------------------
    // Conexao WebSocket: abre ao entrar na pagina e fecha ao sair dela.
    // ---------------------------------------------------------------
    useEffect(() => {
        const socket = criarSocket();
        socketRef.current = socket;

        // Roda na 1a conexao E em toda reconexao (a queda de rede faz o servidor nos esquecer,
        // entao precisamos "sentar na mesa" de novo).
        socket.on("connect", () => {
            setConectado(true);
            socket.emit("mesa:entrar", { salaId: Number(id) }, (resp) => {
                if (resp?.ok) {
                    receber(resp.dados);
                } else {
                    toast.error(resp?.msg || "Não foi possível abrir a mesa.");
                    router.replace("/salas");
                }
            });
        });
        socket.on("disconnect", () => setConectado(false));
        socket.on("connect_error", () => setConectado(false));

        // A cada mudanca na mesa o servidor manda a foto completa.
        socket.on("mesa:estado", receber);

        // O servidor tira da mesa quem nao participa mais da sala (ex.: saiu por outra aba).
        socket.on("mesa:expulso", (dados) => {
            toast.error(dados?.msg || "Você não participa mais desta sala.");
            router.replace("/salas");
        });

        return () => {
            socket.off();
            socket.disconnect();      // o backend entende como "saiu da mesa" (nao sai da sala)
        }
    }, [id])

    function receber(foto) {
        if (!foto) return;
        recebidoEm.current = Date.now();
        setEstado(foto);
    }

    // As fichas que o jogador montou so sao zeradas quando muda a fase ou a rodada.
    // (Nao pode ser a cada "mesa:estado": outro jogador apostando tambem gera uma foto nova
    // e apagaria as fichas que voce estava escolhendo.)
    useEffect(() => {
        setAposta(0);
    }, [estado?.fase, estado?.rodada])

    // ---------------------------------------------------------------
    // Cronometro: "prazo" e "agora" vem do SERVIDOR. Calculamos (prazo - agora) e descontamos o
    // tempo local desde que a foto chegou; assim o relogio do PC do jogador nao atrapalha.
    // ---------------------------------------------------------------
    useEffect(() => {
        if (!estado?.prazo) {
            setRestante(null);
            return;
        }
        const calcular = () => {
            const ms = (estado.prazo - estado.agora) - (Date.now() - recebidoEm.current);
            setRestante(Math.max(0, Math.ceil(ms / 1000)));
        }
        calcular();
        const t = setInterval(calcular, 250);
        return () => clearInterval(t);
    }, [estado])

    // ---------------------------------------------------------------
    // Acoes do jogador (todas respondem { ok, msg } pelo callback do Socket.IO)
    // ---------------------------------------------------------------
    function enviar(evento, dados) {
        socketRef.current?.emit(evento, dados, (resp) => {
            if (resp && !resp.ok) toast.error(resp.msg);
        });
    }
    const apostar = () => enviar("mesa:apostar", { valor: aposta });
    const pedir = () => enviar("mesa:pedir");
    const parar = () => enviar("mesa:parar");

    if (!estado) {
        return (
            <>
                <Carregando />
                {!conectado && <p className="centro tag">Conectando à mesa…</p>}
            </>
        )
    }

    // ---------------------------------------------------------------
    // Dados derivados da foto
    // ---------------------------------------------------------------
    const eu = estado.assentos.find(a => a.usuarioId === usuario.id);
    const minhaVez = estado.vez === usuario.id && eu?.status === "jogando";
    const nomeDaVez = estado.assentos.find(a => a.usuarioId === estado.vez)?.nome;
    const podeApostar = estado.fase === "apostando" && eu && eu.elegivel && !eu.aguardaProxima && !eu.naRodada;
    const nomesFase = {
        aguardando: "Aguardando", apostando: "Apostas", jogando: "Jogando",
        dealer: "Vez do dealer", resultado: "Resultado"
    };

    function mensagem() {
        if (eu?.aguardaProxima) return "Você entrou durante uma rodada. Aguarde a próxima.";
        switch (estado.fase) {
            case "aguardando":
                return "Aguardando jogadores com saldo maior que " + estado.limites.saldoMinimo + "…";
            case "apostando":
                if (!eu) return "Entrando na mesa…";
                if (eu.naRodada) return "Aposta feita! Aguardando os outros…";
                if (!eu.elegivel) return "Saldo insuficiente para jogar.";
                return "Faça sua aposta!";
            case "jogando":
                if (minhaVez) return "Sua vez! Pedir ou parar?";
                if (eu && !eu.naRodada) return "Rodada em andamento: você joga na próxima.";
                return nomeDaVez ? `Vez de ${nomeDaVez}` : "Rodada em andamento…";
            case "dealer":
                return "O dealer está jogando…";
            case "resultado":
                if (eu?.resultado) return textoResultado(eu);
                return "Fim da rodada.";
            default:
                return "";
        }
    }

    function textoResultado(a) {
        const v = Math.abs(a.variacao ?? 0);
        switch (a.resultado) {
            case "blackjack": return `BLACKJACK! +${v}`;
            case "ganhou": return `Você ganhou +${v}`;
            case "empatou": return "Empate: aposta devolvida";
            case "estourou": return `Você estourou -${v}`;
            default: return `Você perdeu -${v}`;
        }
    }

    const textoSelo = { ganhou: "Ganhou", perdeu: "Perdeu", estourou: "Estourou", empatou: "Empate", blackjack: "Blackjack" };

    return (
        <main className="container">
            <div className="barra">
                <h2>{estado.sala.nome} <span className="code" style={{ fontSize: 14 }}>{estado.sala.codigo}</span></h2>
                <div className="row">
                    <span className="fase-badge">Rodada {estado.rodada} · {nomesFase[estado.fase]}</span>
                    {restante !== null && (
                        <span className={`cronometro ${restante <= 5 ? "urgente" : ""}`}>⏱ {restante}s</span>
                    )}
                    <Link href={`/salas/${estado.sala.id}`} className="btn btn-sm">Sair da mesa</Link>
                </div>
            </div>

            {!conectado && <div className="aviso-conexao">Conexão perdida. Tentando reconectar…</div>}

            <div className="mesa-layout">
                <div className="feltro">
                    {/* ---- DEALER: a carta oculta chega como { oculta: true } e vira o verso ---- */}
                    <div className="rotulo">Dealer {estado.dealer.cartas.length > 0 && `· ${estado.dealer.pontos}`}</div>
                    <div className="mao">
                        {estado.dealer.cartas.map((c, i) => <Carta key={i} carta={c} />)}
                    </div>

                    <div className="mensagem">{mensagem()}</div>

                    {/* ---- ASSENTOS: um por participante da sala ---- */}
                    <div className="assentos">
                        {estado.assentos.map(a => (
                            <div key={a.usuarioId}
                                className={`assento ${estado.vez === a.usuarioId ? "vez" : ""} ${a.usuarioId === usuario.id ? "eu" : ""} ${a.saiu || !a.naRodada && estado.fase !== "apostando" ? "fora" : ""}`}>
                                <div className="nome">
                                    <span className={`ponto ${a.online ? "on" : ""}`} />
                                    {a.nome}{a.usuarioId === usuario.id && " (você)"}
                                </div>
                                <div className="info">
                                    {a.saiu ? "saiu da sala" : `saldo ${a.saldo}`}
                                    {a.naRodada && ` · aposta ${a.aposta}`}
                                </div>
                                <div className="mao pequena">
                                    {a.cartas.map((c, i) => <Carta key={i} carta={c} />)}
                                </div>
                                {a.cartas.length > 0 && <div className="info">{a.pontos} pontos</div>}
                                {a.resultado && <span className={`selo ${a.resultado}`}>{textoSelo[a.resultado]} {a.variacao > 0 ? `+${a.variacao}` : a.variacao}</span>}
                                {!a.resultado && a.status === "parou" && <span className="selo">Parou</span>}
                                {/* fechou a aba: continua na sala, mas nao esta na mesa */}
                                {!a.naRodada && !a.saiu && !a.online && <span className="selo">Offline</span>}
                                {!a.naRodada && !a.saiu && a.online && !a.elegivel && <span className="selo perdeu">Sem saldo</span>}
                                {!a.naRodada && !a.saiu && a.online && a.elegivel && (a.aguardaProxima || estado.fase !== "apostando") && <span className="selo">Na próxima</span>}
                            </div>
                        ))}
                    </div>

                    {/* ---- CONTROLES: mudam conforme a fase ---- */}
                    <div className="controles">
                        {podeApostar && (
                            <>
                                <div className="fichas">
                                    {FICHAS.map(v => (
                                        <button key={v} className={`ficha f${v}`} disabled={aposta + v > eu.saldo}
                                            onClick={() => setAposta(aposta + v)}>{v}</button>
                                    ))}
                                </div>
                                <div className="row row-centro">
                                    <button className="btn" disabled={aposta === 0} onClick={() => setAposta(0)}>Limpar</button>
                                    <button className="btn btn-g btn-lg" disabled={aposta < estado.limites.apostaMinima} onClick={apostar}>
                                        Apostar {aposta > 0 ? aposta : ""}
                                    </button>
                                </div>
                            </>
                        )}
                        {minhaVez && (
                            <div className="row row-centro">
                                <button className="btn btn-g btn-lg" onClick={pedir}>Pedir carta</button>
                                <button className="btn btn-r btn-lg" onClick={parar}>Parar</button>
                            </div>
                        )}
                    </div>
                </div>

                {/* ---- LOG DA MESA ---- */}
                <div className="card">
                    <h3>Acontecendo na mesa</h3>
                    <div className="log" ref={logRef}>
                        {estado.log.map(l => <div key={l.id}>{l.texto}</div>)}
                    </div>
                </div>
            </div>
        </main>
    )
}
