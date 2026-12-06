'use client'

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useContext, useEffect, useState } from "react";
import UsuarioContext from "../context/userContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faHouse,
    faUserGroup,
    faDoorOpen,
    faBars,
    faChevronDown,
    faChevronLeft,
    faRightFromBracket,
    faAngleUp
} from "@fortawesome/free-solid-svg-icons";
import "../fontawesome";

// Itens do menu lateral. Para criar uma nova página no admin, basta adicionar uma linha aqui.
const inicio = { href: "/admin", label: "Início", icon: faHouse, exact: true };
const menu = [
    { href: "/admin/usuarios", label: "Usuários", icon: faUserGroup },
    { href: "/admin/salas", label: "Salas", icon: faDoorOpen },
];

// Estrutura do SB Admin 2 (sidebar + topbar + conteúdo), agora com o estado da barra lateral em React.
export default function AdminShell({ children }) {
    const { usuario, sair } = useContext(UsuarioContext);
    const pathname = usePathname();
    const [recolhida, setRecolhida] = useState(false);
    const [mostrarTopo, setMostrarTopo] = useState(false);

    useEffect(() => {
        // Em telas bem pequenas a barra lateral já começa recolhida
        if (window.matchMedia("(max-width: 479px)").matches) {
            setRecolhida(true);
        }

        const aoRolar = () => setMostrarTopo(window.scrollY > 100);
        aoRolar();
        window.addEventListener("scroll", aoRolar, { passive: true });
        return () => window.removeEventListener("scroll", aoRolar);
    }, []);

    function voltarAoTopo() {
        const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduzir ? "auto" : "smooth" });
    }

    function itemMenu(item) {
        const ativo = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
            <li className={`nav-item${ativo ? " active" : ""}`} key={item.href}>
                <Link className="nav-link" href={item.href} aria-current={ativo ? "page" : undefined}>
                    <FontAwesomeIcon icon={item.icon} fixedWidth className="lp-nav-icon" />
                    <span>{item.label}</span>
                </Link>
            </li>
        );
    }

    return (
        <div>
            <div id="wrapper">

                <ul className={`navbar-nav bg-gradient-dark sidebar sidebar-dark accordion${recolhida ? " toggled" : ""}`} id="accordionSidebar">

                    <li>
                        <Link className="sidebar-brand d-flex align-items-center" href="/admin">
                            <img className="lp-brand-logo" src="/img/logo.png" alt="" />
                            <span className="sidebar-brand-text lp-brand-text">LUPUS<span>21</span></span>
                        </Link>
                    </li>

                    {itemMenu(inicio)}

                    <hr className="sidebar-divider" />

                    <div className="sidebar-heading">
                        Menu
                    </div>
                    {menu.map(itemMenu)}

                    <li className="lp-sidebar-foot d-none d-md-block">
                        <button
                            type="button"
                            className="lp-collapse-btn"
                            onClick={() => setRecolhida(valor => !valor)}
                            aria-label={recolhida ? "Expandir o menu" : "Recolher o menu"}
                        >
                            <FontAwesomeIcon icon={faChevronLeft} />
                        </button>
                    </li>

                </ul>

                <div id="content-wrapper" className="d-flex flex-column">

                    <div id="content">

                        <nav className="navbar navbar-expand navbar-dark topbar mb-4 static-top">

                            <button
                                type="button"
                                className="lp-topbar-toggle d-md-none mr-3"
                                onClick={() => setRecolhida(valor => !valor)}
                                aria-label={recolhida ? "Abrir o menu" : "Fechar o menu"}
                            >
                                <FontAwesomeIcon icon={faBars} />
                            </button>

                            <ul className="navbar-nav ml-auto">

                                <div className="topbar-divider d-none d-sm-block"></div>

                                <li className="nav-item dropdown no-arrow">
                                    <a className="nav-link dropdown-toggle" href="#" id="userDropdown" role="button"
                                        data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">
                                        <span className="mr-2 d-none d-lg-inline small">{usuario.nome}</span>
                                        <img className="img-profile rounded-circle"
                                            src="/img/user.jpg" alt="Foto do usuário" />
                                        <FontAwesomeIcon icon={faChevronDown} className="lp-caret ml-2" />
                                    </a>

                                    <div className="dropdown-menu dropdown-menu-right animated--grow-in"
                                        aria-labelledby="userDropdown">
                                        <a className="dropdown-item" href="#" data-toggle="modal" data-target="#logoutModal">
                                            <FontAwesomeIcon icon={faRightFromBracket} fixedWidth className="mr-2 text-muted" />
                                            Sair
                                        </a>
                                    </div>
                                </li>

                            </ul>

                        </nav>

                        <div className="container-fluid">
                            <main className="lp-main">
                                {children}
                            </main>
                        </div>

                    </div>

                </div>

            </div>

            <button
                type="button"
                className={`lp-to-top${mostrarTopo ? " is-visible" : ""}`}
                onClick={voltarAoTopo}
                aria-label="Voltar ao topo"
            >
                <FontAwesomeIcon icon={faAngleUp} />
            </button>

            <div className="modal fade" id="logoutModal" tabIndex="-1" role="dialog" aria-labelledby="logoutModalLabel"
                aria-hidden="true">
                <div className="modal-dialog modal-dialog-centered" role="document">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h5 className="modal-title" id="logoutModalLabel">Pronto para sair?</h5>
                            <button className="close" type="button" data-dismiss="modal" aria-label="Fechar">
                                <span aria-hidden="true">×</span>
                            </button>
                        </div>
                        <div className="modal-body">Clique em "Sair" para encerrar a sessão no sistema.</div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" type="button" data-dismiss="modal">Cancelar</button>
                            <button className="btn btn-primary" onClick={sair} data-dismiss="modal">Sair</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
