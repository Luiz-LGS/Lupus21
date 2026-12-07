'use client'

import { ApiClient } from "@/utils/apiClient";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import Carregando from "../../components/Carregando";

// [FEITO] Requisitos da area restrita:
//   - "Exibir as salas do usuario"        -> GET /sala
//   - "Entrar em uma sala atraves do codigo" -> POST /sala/entrar
//   - atalho para "Criacao de uma nova sala" -> /salas/nova
export default function Salas() {

    const [salas, setSalas] = useState(null);   // null = ainda carregando
    const codigo = useRef("");
    const router = useRouter();

    async function carregar() {
        let resposta = await ApiClient.get("/sala");
        setSalas(Array.isArray(resposta) ? resposta : []);
    }

    useEffect(() => {
        carregar();
    }, [])

    async function entrarPorCodigo(e) {
        e.preventDefault();
        let cod = codigo.current.value.trim();
        if (!cod) {
            toast.error("Digite o código da sala!");
            return;
        }
        let sala = await ApiClient.post("/sala/entrar", { codigo: cod });
        if (sala) {
            toast.success(`Você entrou em "${sala.nome}"!`);
            router.push(`/mesa/${sala.id}`);   // o jogo comeca ao entrar na sala
        }
    }

    async function sair(sala) {
        if (!confirm(`Sair da sala "${sala.nome}"?`)) return;
        let resposta = await ApiClient.post(`/sala/${sala.id}/sair`, {});
        if (resposta) {
            toast.success("Você saiu da sala.");
            carregar();
        }
    }

    if (salas === null) return <Carregando />

    return (
        <main className="container">
            <div className="barra">
                <h2>Minhas salas</h2>
                <Link href="/salas/nova" className="btn btn-g">+ Nova sala</Link>
            </div>

            <form className="card" onSubmit={entrarPorCodigo} style={{ marginBottom: 24 }}>
                <h3>Entrar com um código</h3>
                <p className="tag">Peça o código para quem criou a sala.</p>
                <div className="row" style={{ marginTop: 12 }}>
                    <input ref={codigo} placeholder="Ex.: 1" maxLength={10} inputMode="numeric" style={{ flex: 1, minWidth: 180 }} />
                    <button type="submit" className="btn btn-p">Entrar na sala</button>
                </div>
            </form>

            {salas.length === 0 ? (
                <div className="card vazio">
                    <div className="ico">🃏</div>
                    <h3>Você ainda não está em nenhuma sala</h3>
                    <p className="tag">Crie uma sala nova ou entre com um código.</p>
                </div>
            ) : (
                salas.map(sala => (
                    <div key={sala.id} className="card sala-card">
                        <div>
                            <h3>{sala.nome}</h3>
                            <span className="tag">{sala.qtdParticipantes} jogador(es) · código </span>
                            <span className="code">{sala.codigo}</span>
                        </div>
                        <div className="row">
                            <Link href={`/salas/${sala.id}`} className="btn btn-sm btn-p">Abrir</Link>
                            <button className="btn btn-sm btn-r" onClick={() => sair(sala)}>Sair</button>
                        </div>
                    </div>
                ))
            )}
        </main>
    )
}
