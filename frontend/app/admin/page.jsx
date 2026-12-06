'use client'

import { useEffect, useState } from "react";
import { ApiClient } from "@/utils/apiClient";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faUserGroup,
    faDoorOpen,
    faDice,
    faCoins,
    faChevronRight
} from "@fortawesome/free-solid-svg-icons";



// Regras da mesa, conforme o README do projeto
const regras = [
    ["Saldo inicial", "1.000"],
    ["Aposta", "Só joga quem tem saldo acima de 10"],
    ["Dealer", "Pede até 16 e para a partir de 17"],
    ["Vitória", "Paga 1:1"],
    ["Empate", "Devolve a aposta"],
    ["Blackjack natural", "Paga 3:2"],
];

const atalhos = [
    { href: "/admin/usuarios", titulo: "Ver usuários", icone: faUserGroup },
    { href: "/admin/salas", titulo: "Ver salas", icone: faDoorOpen },
];

export default function Admin(){
    const [usuarios, setUsuarios] = useState(null);
    const [salas, setSalas] = useState(null);
    useEffect(() => {
        ApiClient.get('/usuario').then(r => setUsuarios(Array.isArray(r) ? r.length : null));
        ApiClient.get('/sala').then(r => setSalas(Array.isArray(r) ? r.length : null));
    }, []);
    const resumo = [
        { titulo: 'Usuários cadastrados', valor: usuarios, icone: faUserGroup },
        { titulo: 'Minhas salas', valor: salas, icone: faDoorOpen }
    ];

    return(
        <div>
            <div className="lp-page-head">
                <div>
                    <h1 className="lp-page-title">Painel</h1>
                    <p className="lp-page-sub">Visão geral da plataforma Lupus21.</p>
                </div>
            </div>

            <div className="row">
                {resumo.map(item => (
                    <div className="col-xl-3 col-md-6 mb-4" key={item.titulo}>
                        <div className="card lp-stat">
                            <div className="lp-stat-icon">
                                <FontAwesomeIcon icon={item.icone} />
                            </div>
                            <div>
                                <div className="lp-stat-label">{item.titulo}</div>
                                <div className="lp-stat-value">{item.valor === null ? "—" : item.valor.toLocaleString("pt-BR")}</div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="row">
                <div className="col-lg-7 mb-4">
                    <div className="card h-100">
                        <div className="card-header">Regras da mesa</div>
                        <dl className="lp-rules">
                            {regras.map(([nome, valor]) => (
                                <div key={nome}>
                                    <dt>{nome}</dt>
                                    <dd>{valor}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </div>

                <div className="col-lg-5 mb-4">
                    <div className="card">
                        <div className="card-header">Acesso rápido</div>
                        <div className="list-group list-group-flush">
                            {atalhos.map(atalho => (
                                <Link href={atalho.href} className="list-group-item list-group-item-action lp-shortcut" key={atalho.href}>
                                    <FontAwesomeIcon icon={atalho.icone} fixedWidth className="lp-shortcut-icon" />
                                    <span>{atalho.titulo}</span>
                                    <FontAwesomeIcon icon={faChevronRight} className="lp-shortcut-arrow" />
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )

}
