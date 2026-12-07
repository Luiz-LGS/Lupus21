'use client'
import Link from "next/link";
import { useContext } from "react";
import UsuarioContext from "../context/userContext";

// Usa o Context API: quem ja esta logado nao ve o convite para criar conta.
export default function BotoesSobre() {
  const { usuario, carregando } = useContext(UsuarioContext);

  return (
    <div className="row row-centro" style={{ marginTop: 32 }}>
      {!carregando && (usuario
        ? <Link href="/salas" className="btn btn-g btn-lg">Minhas salas</Link>
        : <Link href="/cadastro" className="btn btn-g btn-lg">Criar conta</Link>)}
      <Link href="/regras" className="btn btn-lg">Ver as regras</Link>
    </div>
  );
}
