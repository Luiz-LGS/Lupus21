'use client'

import { ApiClient } from "@/utils/apiClient";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import toast from "react-hot-toast";

// [FEITO] Requisito: "Registro de um novo usuario" (area publica).
// Chama POST /cadastrar. A confirmacao de senha e validada aqui no frontend
// (o CADASTRO.md do backend ja avisava que a confirmacao ficava no frontend).
export default function Cadastro() {

    let nome = useRef("");
    let email = useRef("");
    let senha = useRef("");
    let confirmar = useRef("");

    const router = useRouter();

    async function cadastrar(e) {
        e.preventDefault();

        if(!nome.current.value.trim() || !email.current.value.trim() || !senha.current.value) {
            toast.error("Preencha nome, e-mail e senha!");
            return;
        }
        // E-mail: texto@dominio.algo, sem espacos
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.current.value.trim())) {
            toast.error("Informe um e-mail válido (ex.: voce@email.com)!");
            return;
        }
        // Senha: no minimo 8 caracteres, com pelo menos uma letra e um numero
        let s = senha.current.value;
        if(s.length < 8 || !/[A-Za-z]/.test(s) || !/[0-9]/.test(s)) {
            toast.error("A senha deve ter no mínimo 8 caracteres, com letras e números!");
            return;
        }
        if(senha.current.value !== confirmar.current.value) {
            toast.error("As senhas não conferem!");
            return;
        }

        let resposta = await ApiClient.post("/cadastrar", {
            nome: nome.current.value,
            email: email.current.value,
            senha: senha.current.value
        });
        if(resposta) {
            toast.success("Conta criada! Faça o login.");
            router.replace("/login");
        }
    }

    return (
        <main className="container">
            <form className="card form-card" onSubmit={cadastrar}>
                <img className="logo-form" src="/img/logo.png" alt="Lúpus21" />
                <h2>Criar conta</h2>
                <label>Nome</label>
                <input ref={nome} placeholder="Seu nome" maxLength={100} autoComplete="name" />

                <label>E-mail</label>
                <input ref={email} type="email" placeholder="voce@email.com" maxLength={100} autoComplete="email" />

                <label>Senha</label>
                <input ref={senha} type="password" placeholder="mínimo 8, com letras e números" maxLength={200} autoComplete="new-password" />

                <label>Confirmar senha</label>
                <input ref={confirmar} type="password" placeholder="repita a senha" autoComplete="new-password" />

                <button type="submit" className="btn btn-g">Criar conta</button>
                <div className="sub">Já tem conta? <Link href="/login">Entrar</Link></div>
            </form>
        </main>
    )
}
