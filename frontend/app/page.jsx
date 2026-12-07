import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faRightToBracket, faUserShield } from "@fortawesome/free-solid-svg-icons";
import styles from "./page.module.css";

export default function Home() {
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
          <Link href="/login" className="btn btn-primary btn-lg">
            <FontAwesomeIcon icon={faRightToBracket} />
            <span className="ml-2">Entrar</span>
          </Link>
          <Link href="/cadastro" className="btn btn-outline-light btn-lg">
            <FontAwesomeIcon icon={faUserShield} />
            <span className="ml-2">Criar conta</span>
          </Link>
          <Link href="/sobre" className="btn btn-outline-light btn-lg">Sobre</Link>
          <Link href="/regras" className="btn btn-outline-light btn-lg">Regras</Link>
        </div>
      </div>
    </main>
  );
}
