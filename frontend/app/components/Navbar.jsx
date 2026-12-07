'use client'
import Link from "next/link";
import { useContext } from "react";
import UsuarioContext from "../context/userContext";

// [FEITO] Barra de navegacao. Usa o Context API para mudar conforme o usuario:
// visitante ve "Entrar / Criar conta"; logado ve "Minhas salas", seu nome e "Sair".
export default function Navbar() {

    const { usuario, sair } = useContext(UsuarioContext);

    return (
        <nav className="navbar">
            <Link href="/" className="brand">
                <img src="/img/logo.png" alt="Lúpus21" />
                <span>Lúpus<b>21</b></span>
            </Link>
            <div className="links">
                <Link href="/sobre" className="link-nav">Sobre</Link>
                <Link href="/regras" className="link-nav">Regras</Link>
                {usuario ? (
                    <>
                        <Link href="/salas" className="link-nav">Minhas salas</Link>
                        <span className="ola">Olá, {usuario.nome}</span>
                        <button className="btn btn-sm" onClick={sair}>Sair</button>
                    </>
                ) : (
                    <>
                        <Link href="/login" className="btn btn-sm">Entrar</Link>
                        <Link href="/cadastro" className="btn btn-sm btn-p">Criar conta</Link>
                    </>
                )}
            </div>
        </nav>
    )
}
