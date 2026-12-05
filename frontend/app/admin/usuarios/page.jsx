'use client'
import Link from "next/link";
import { FaPlus, FaPen, FaTrashAlt } from "react-icons/fa";

export default function Usuario(){

    return(
        <div>
            <h1>Usuários</h1>
            <p>Aqui estão todos os usuários cadastrados no nosso sistema:</p>
            <Link href="#" className="btn btn-primary">
                <FaPlus />
                <span className="ml-2">Novo usuário</span>
            </Link>
            <hr />
            <div className="table-responsive">
                <table className="table table-bordered rounded overflow-hidden">
                    <thead className="table-dark ">
                        <th>ID</th>
                        <th>Nome</th>
                        <th>Email</th>
                        <th>Perfil</th>
                        <th>Ações</th>
                    </thead>
                    <tbody>
                        
                        <tr>
                            <td>Teste</td>
                            <td>Teste</td>
                            <td>Teste</td>
                            <td>Teste</td>
                            <td>
                                <div className="">
                                    <button className="btn btn-primary mx-2">
                                        <FaPen />
                                        <span className="ml-2">Editar</span>
                                    </button>
                                    <button className="btn btn-danger">
                                        <FaTrashAlt />
                                        <span className="ml-2">Excluir</span>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    )

}