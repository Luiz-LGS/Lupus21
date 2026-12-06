'use client'

import { ApiClient } from "@/utils/apiClient";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import UsuarioContext from "../../../context/userContext";
import Carregando from "../../../components/Carregando";

// [FEITO] Lobby da sala: mostra o codigo para convidar, quem esta na sala e permite
//   - ir para a mesa  (/mesa/:id, onde o jogo acontece por WebSocket)
//   - "Sair da sala"  -> POST /sala/:id/sair
// Dados vindos de GET /sala/:id (so quem participa consegue ver; senao a API devolve 403).
export default function Lobby() {

    const { id } = useParams();     // [AULA] mesmo hook que o professor usa em paginas com [id]
    const router = useRouter();
    const { usuario } = useContext(UsuarioContext);
    const [sala, setSala] = useState(null);

    async function carregar() {
        let resposta = await ApiClient.get(`/sala/${id}`);
        if (resposta) {
            setSala(resposta);
        }
        else {
            router.replace("/salas");   // sem acesso / sala inexistente (o toast ja mostrou o motivo)
        }
    }

    useEffect(() => {
        carregar();
    }, [id])

    async function sair() {
        if (!confirm(`Sair da sala "${sala.nome}"?`)) return;
        let resposta = await ApiClient.post(`/sala/${id}/sair`, {});
        if (resposta) {
            toast.success("Você saiu da sala.");
            router.replace("/salas");
        }
    }

    async function copiar() {
        try {
            await navigator.clipboard.writeText(sala.codigo);
            toast.success("Código copiado!");
        } catch {
            toast.error("Não foi possível copiar. Selecione e copie manualmente.");
        }
    }

    if (!sala) return <Carregando />

    return (
        <main className="container">
            <div className="barra">
                <h2>{sala.nome}</h2>
                <Link href="/salas" className="btn btn-sm">← Minhas salas</Link>
            </div>

            <div className="mesa-layout">
                <div className="card centro">
                    <p className="tag">Código da sala</p>
                    <div><span className="code codigo-grande">{sala.codigo}</span></div>
                    <div className="row row-centro">
                        <button className="btn btn-sm" onClick={copiar}>Copiar código</button>
                    </div>
                    <p className="tag" style={{ marginTop: 18 }}>
                        {sala.qtdParticipantes}/{sala.maxJogadores} jogadores. O jogo começa quando alguém abre a mesa.
                    </p>
                    <div className="row row-centro" style={{ marginTop: 14 }}>
                        <Link href={`/mesa/${sala.id}`} className="btn btn-g btn-lg">Ir para a mesa ♠</Link>
                        <button className="btn btn-r btn-lg" onClick={sair}>Sair da sala</button>
                    </div>
                </div>

                <div className="card">
                    <h3>Jogadores</h3>
                    <div className="lista-jog">
                        {sala.participantes.map(p => (
                            <div key={p.id} className="item">
                                <span>{p.nome}{p.usuarioId === usuario.id ? " (você)" : ""}{p.usuarioId === sala.donoId ? " 👑" : ""}</span>
                                <span className="tag">saldo {p.saldo}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </main>
    )
}
