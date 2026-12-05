'use client'
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faPen, faTrashCan } from "@fortawesome/free-solid-svg-icons";

export default function Usuario(){

    return(
        <div>
            <div className="lp-page-head">
                <div>
                    <h1 className="lp-page-title">Usuários</h1>
                    <p className="lp-page-sub">Aqui estão todos os usuários cadastrados no nosso sistema.</p>
                </div>
                <Link href="#" className="btn btn-primary">
                    <FontAwesomeIcon icon={faPlus} />
                    <span className="ml-2">Novo usuário</span>
                </Link>
            </div>

            <div className="card">
                <div className="table-responsive">
                    <table className="table table-hover lp-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Nome</th>
                                <th>Email</th>
                                <th>Perfil</th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            
                            {/* Linha de exemplo: trocar pelos usuários vindos do backend */}
                            <tr>
                                <td>1</td>
                                <td>Teste</td>
                                <td>teste@lupus21.com</td>
                                <td>
                                    <span className="lp-badge lp-badge-admin">Administrador</span>
                                </td>
                                <td>
                                    <div className="d-flex">
                                        <button className="btn btn-secondary btn-sm mr-2">
                                            <FontAwesomeIcon icon={faPen} />
                                            <span className="ml-2">Editar</span>
                                        </button>
                                        <button className="btn btn-danger btn-sm">
                                            <FontAwesomeIcon icon={faTrashCan} />
                                            <span className="ml-2">Excluir</span>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )

}
