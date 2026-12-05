'use client'

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faEnvelope,
    faLock,
    faEye,
    faEyeSlash,
    faRightToBracket
} from "@fortawesome/free-solid-svg-icons";
import "../fontawesome";
import styles from "./login.module.css";

export default function Login(){

    const [mostrarSenha, setMostrarSenha] = useState(false);

    function entrar(e){
        // Evita recarregar a página (e colocar a senha na URL).
        // Falta ligar ao backend: POST http://localhost:5000/login com { email, senha }
        e.preventDefault();
    }

    return(
        <main className={styles.page}>

            <section className={styles.brand}>
                <Image className={styles.logo} src="/img/logo.png" alt="" width={559} height={611} priority />
                <h1 className={styles.wordmark}>LUPUS<span>21</span></h1>
                <p className={styles.tagline}>Jogo de Cassino, teste a sua sorte!</p>
            </section>

            <section className={styles.formArea}>
                <form className={styles.form} onSubmit={entrar}>
                    <h2 className={styles.title}>Entrar</h2>
                    <p className={styles.subtitle}>Acesse a sua conta para voltar às mesas.</p>

                    <div className="form-group">
                        <label htmlFor="email">E-mail</label>
                        <div className="input-group">
                            <div className="input-group-prepend">
                                <span className="input-group-text">
                                    <FontAwesomeIcon icon={faEnvelope} fixedWidth />
                                </span>
                            </div>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                className="form-control"
                                placeholder="voce@exemplo.com"
                                autoComplete="email"
                                maxLength={100}
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="senha">Senha</label>
                        <div className="input-group">
                            <div className="input-group-prepend">
                                <span className="input-group-text">
                                    <FontAwesomeIcon icon={faLock} fixedWidth />
                                </span>
                            </div>
                            <input
                                id="senha"
                                name="senha"
                                type={mostrarSenha ? "text" : "password"}
                                className="form-control"
                                placeholder="Digite a sua senha"
                                autoComplete="current-password"
                                maxLength={200}
                                required
                            />
                            <div className="input-group-append">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => setMostrarSenha(valor => !valor)}
                                    aria-label={mostrarSenha ? "Ocultar a senha" : "Mostrar a senha"}
                                >
                                    <FontAwesomeIcon icon={mostrarSenha ? faEyeSlash : faEye} fixedWidth />
                                </button>
                            </div>
                        </div>
                    </div>

                    <button type="submit" className={`btn btn-primary btn-block ${styles.submit}`}>
                        <FontAwesomeIcon icon={faRightToBracket} />
                        <span className="ml-2">Entrar</span>
                    </button>

                    <Link href="/" className={styles.back}>Voltar para o início</Link>
                </form>
            </section>

        </main>
    )

}
