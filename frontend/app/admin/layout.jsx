import Link from "next/link"
import { FaDoorOpen } from "react-icons/fa";
import { FaHouse, FaUserGroup } from "react-icons/fa6";


export default function layoutadmin({ children }) {
    return (
        <div>
            <div id="wrapper">

                <ul className="navbar-nav bg-gradient-dark sidebar sidebar-dark accordion" id="accordionSidebar">

                    <a className="sidebar-brand bg-dark d-flex align-items-center justify-content-center" href="index.html">
                        <div className="" >
                            <img src="/img/logo.png" alt="logoLupus" width={20} />
                        </div>
                        <div className="mx-3">Lupus21</div>
                    </a>

                    <hr className="sidebar-divider my-0" />

                    <li className="nav-item active">
                        <Link className="nav-link" href="/admin">
                            <FaHouse />
                            <span className="ml-2">Início</span>
                        </Link>
                    </li>

                    <hr className="sidebar-divider" />

                    <div className="sidebar-heading">
                        Menu
                    </div>
                    <li className="nav-item">
                        <Link className="nav-link" href="/admin/usuarios">
                            <FaUserGroup />
                            <span className="ml-2">Usuários</span>
                        </Link>
                    </li>

                    <li className="nav-item">
                        <Link className="nav-link" href="/admin/salas">
                            <FaDoorOpen />
                            <span className="ml-2">Salas</span>
                        </Link>
                    </li>

                </ul>

                <div id="content-wrapper" className="d-flex flex-column">

                    <div id="content">

                        <nav className="navbar navbar-expand navbar-light bg-white topbar mb-4 static-top shadow">

                            <button id="sidebarToggleTop" className="btn btn-link d-md-none rounded-circle mr-3">
                                <i className="fa fa-bars"></i>
                            </button>

                            <ul className="navbar-nav ml-auto">

                                <div className="topbar-divider d-none d-sm-block"></div>


                                <li className="nav-item dropdown no-arrow">
                                    <a className="nav-link dropdown-toggle" href="#" id="userDropdown" role="button"
                                        data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">
                                        <span className="mr-2 d-none d-lg-inline text-gray-600 small">Usuário</span>
                                        <img className="img-profile rounded-circle"
                                            src="/img/user.jpg" />
                                    </a>

                                    <div className="dropdown-menu dropdown-menu-right shadow animated--grow-in"
                                        aria-labelledby="userDropdown">
                                        <div className="dropdown-divider"></div>
                                        <a className="dropdown-item" href="#" data-toggle="modal" data-target="#logoutModal">
                                            <i className="fas fa-sign-out-alt fa-sm fa-fw mr-2 text-gray-400"></i>
                                            Logout
                                        </a>
                                    </div>
                                </li>

                            </ul>

                        </nav>



                        <div className="container-fluid">
                            <div style={{ minHeight: 800 }}>
                                {children}
                            </div>

                        </div>


                    </div>


                </div>


            </div>



            <a className="scroll-to-top rounded" href="#page-top">
                <i className="fas fa-angle-up"></i>
            </a>


            <div className="modal fade" id="logoutModal" tabIndex="-1" role="dialog" aria-labelledby="exampleModalLabel"
                aria-hidden="true">
                <div className="modal-dialog" role="document">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h5 className="modal-title" id="exampleModalLabel">Pronto para sair?</h5>
                            <button className="close" type="button" data-dismiss="modal" aria-label="Close">
                                <span aria-hidden="true">×</span>
                            </button>
                        </div>
                        <div className="modal-body">Clique no botão "logout" abaixo para sair do sistema</div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" type="button" data-dismiss="modal">Cancelar</button>
                            <button className="btn btn-primary" >Logout</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}