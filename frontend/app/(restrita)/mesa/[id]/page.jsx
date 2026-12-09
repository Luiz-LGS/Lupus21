'use client'

import { useParams, useRouter } from "next/navigation";
import { useContext, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { criarSocket } from "@/utils/socket";
import UsuarioContext from "../../../context/userContext";
import MesaJogo from "../../../components/MesaJogo";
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


export default function Mesa() {

    const { id } = useParams();
    const router = useRouter();
    const { usuario } = useContext(UsuarioContext);

    const [estado, setEstado] = useState(null);
    const [conectado, setConectado] = useState(false);
    const [aposta, setAposta] = useState(0);          // valor que o jogador esta montando com as fichas
    const [restante, setRestante] = useState(null);   // segundos que faltam na fase atual
    const socketRef = useRef(null);
    const recebidoEm = useRef(0);                     // quando a ultima foto chegou (relogio local)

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

    return <MesaJogo estado={estado} usuario={usuario} conectado={conectado}
        restante={restante} aposta={aposta} setAposta={setAposta}
        apostar={apostar} pedir={pedir} parar={parar} />;
}
