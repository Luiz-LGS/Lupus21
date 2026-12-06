'use client'
import { ApiClient } from "@/utils/apiClient";
import { useRouter } from "next/navigation";
import { createContext, useEffect, useState } from "react";

// =====================================================================
// [AULA] Context API do usuario logado (mesmo padrao do client/app/context/userContext.jsx
// do professor): ao abrir o site chama GET /login/cookie; se o cookie for valido guarda o
// usuario no contexto, e qualquer componente le com useContext(UsuarioContext).
// Requisito: "Context API para personalizar o acesso do usuario logado".
//
// [FEITO] Diferencas em relacao ao exemplo da aula:
//  - "carregando": paginas publicas NAO ficam presas na tela "Carregando"; so a area restrita
//    espera (veja app/(restrita)/layout.jsx).
//  - sair(): chama POST /login/logout (o backend apaga o cookie) e limpa o contexto.
// =====================================================================
const UsuarioContext = createContext();

export const UsuarioProvider = ({children}) => {

    const [usuario, setUsuario] = useState(null);
    const [carregando, setCarregando] = useState(true);

    const router = useRouter();

    async function carregarUsuario() {
        let resposta = await ApiClient.get("/login/cookie");
        if(resposta) {
            setUsuario(resposta);
        }
        else {
            setUsuario(null);
        }
        setCarregando(false);
    }

    async function sair() {
        const resposta = await ApiClient.post("/login/logout", {});
        if (!resposta) return;
        setUsuario(null);
        router.replace("/login");
    }

    useEffect(() => {
        carregarUsuario();
    }, [])

    return <UsuarioContext.Provider value={{usuario, setUsuario, carregando, sair}}>
        {children}
    </UsuarioContext.Provider>
}

export default UsuarioContext;
