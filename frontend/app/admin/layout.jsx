'use client'
import { useContext, useEffect } from "react";
import { useRouter } from "next/navigation";
import UsuarioContext from "../context/userContext";
import AdminShell from "./AdminShell";

export default function layoutadmin({ children }) {
    const { usuario, carregando } = useContext(UsuarioContext);
    const router = useRouter();
    useEffect(() => {
        if (!carregando && !usuario) router.replace('/login');
        else if (usuario && usuario.perfil?.id !== 2) router.replace('/salas');
    }, [usuario, carregando, router]);
    if (carregando || usuario?.perfil?.id !== 2) return <p>Verificando acesso...</p>;
    return (
        <AdminShell>
            {children}
        </AdminShell>
    )
}
