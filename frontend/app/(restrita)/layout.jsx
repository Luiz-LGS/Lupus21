'use client'
import { useContext, useEffect } from "react";
import { useRouter } from "next/navigation";
import UsuarioContext from "../context/userContext";
import Navbar from "../components/Navbar";
import Carregando from "../components/Carregando";

// [FEITO] Guarda da AREA RESTRITA (requisito: "Middleware para validar a navegacao das paginas").
// Sao DUAS camadas, como na aula:
//   1) frontend/proxy.js (o "middleware" do Next 16) barra quem nao tem o cookie "Lupus-21"
//      ANTES de a pagina carregar;
//   2) este layout confirma de verdade com o backend (o Context chama GET /login/cookie):
//      se o cookie existir mas estiver expirado/invalido, o usuario volta para o login.
// Todas as paginas dentro da pasta (restrita) - salas, mesa e admin - passam por aqui.
// O nome entre parenteses e um "route group": organiza o codigo sem aparecer na URL.
export default function LayoutRestrita({ children }) {

    const { usuario, carregando } = useContext(UsuarioContext);
    const router = useRouter();

    useEffect(() => {
        if (!carregando && !usuario) {
            router.replace("/login");
        }
    }, [carregando, usuario])

    if (carregando || !usuario) {
        return <Carregando />
    }

    return <div className="jogo-area"><Navbar />{children}</div>;
}
