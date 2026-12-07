'use client'

import { ApiClient } from "@/utils/apiClient";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import toast from "react-hot-toast";

// [FEITO] Requisito: "Criacao de uma nova sala de jogo" -> POST /sala.
// O backend gera o codigo da sala e ja coloca o criador como participante (saldo 1000).
export default function NovaSala() {

    const nome = useRef("");
    const router = useRouter();

    async function criar(e) {
        e.preventDefault();
        if (!nome.current.value.trim()) {
            toast.error("Dê um nome para a sala!");
            return;
        }
        let sala = await ApiClient.post("/sala", { nome: nome.current.value.trim() });
        if (sala) {
            toast.success("Sala criada!");
            router.replace(`/mesa/${sala.id}`);   // o jogo comeca ao entrar; o codigo aparece no topo da mesa
        }
    }

    return (
        <main className="container">
            <form className="card form-card" onSubmit={criar}>
                <h2>Nova sala</h2>
                <label>Nome da sala</label>
                <input ref={nome} placeholder="Ex.: Mesa da turma" maxLength={60} />
                <button type="submit" className="btn btn-g">Criar sala</button>
                <p className="tag">Você recebe um código para convidar os amigos. Todos começam com 1000.</p>
            </form>
        </main>
    )
}
