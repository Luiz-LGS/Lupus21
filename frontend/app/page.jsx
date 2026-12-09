'use client'

import { useContext } from "react";
import UsuarioContext from "./context/userContext";
import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faRightToBracket, faUserShield } from "@fortawesome/free-solid-svg-icons";
import styles from "./page.module.css";

export default function Home() {
  const { usuario, carregando, sair } = useContext(UsuarioContext);

  return (
    <main className={styles.hero}>
      <span className={styles.numeral} aria-hidden="true">21</span>

      <div className={styles.content}>
        <Image
          className={styles.logo}
          src="/img/logo.png"
          alt=""
          width={559}
          height={611}
          priority
        />
        <h1 className={styles.title}>LUPUS<span>21</span></h1>
        <p className={styles.tagline}>Plataforma FIPP21: Blackjack multiplayer da FIPP. Crie sua conta, convide amigos para uma sala e jogue 21 contra o dealer.</p>

        <div className={styles.actions}>
          {carregando ? <span role="status">Verificando sessão...</span> : <>
          <Link href={usuario ? "/salas" : "/login"} className="btn btn-primary btn-lg">
            <FontAwesomeIcon icon={faRightToBracket} />
            <span className="ml-2">{usuario ? "Minhas salas" : "Entrar"}</span>
          </Link>
          {usuario ? <button type="button" onClick={sair} className="btn btn-outline-light btn-lg">Sair</button> :
          <Link href="/cadastro" className="btn btn-outline-light btn-lg">
            <FontAwesomeIcon icon={faUserShield} />
            <span className="ml-2">Criar conta</span>
          </Link>}
          </>}
          <Link href="/sobre" className="btn btn-outline-light btn-lg">Sobre</Link>
          <Link href="/regras" className="btn btn-outline-light btn-lg">Regras</Link>
        </div>
      </div>
    </main>
  );
}
