'use client'
import { useEffect, useState } from 'react';
import { ApiClient } from '@/utils/apiClient';

export default function ListaUsuarios() {
    const [lista, setLista] = useState(null);
    useEffect(() => { ApiClient.get('/usuario').then(r => setLista(Array.isArray(r) ? r : [])); }, []);
    return <div>
        <div className="lp-page-head"><div><h1 className="lp-page-title">Usuários</h1>
            <p className="lp-page-sub">Contas cadastradas na plataforma.</p></div></div>
        <div className="card"><div className="table-responsive">
            <table className="table table-hover lp-table">
                <thead><tr><th>ID</th><th>Nome</th><th>E-mail</th><th>Perfil</th></tr></thead>
                <tbody>{lista === null ? <tr><td colSpan={4}>Carregando...</td></tr> : lista.map(u =>
                    <tr key={u.id}><td>{u.id}</td><td>{u.nome}</td><td>{u.email}</td>
                        <td>{u.perfil?.descricao}</td></tr>
                )}</tbody>
            </table>
        </div></div>
    </div>;
}
