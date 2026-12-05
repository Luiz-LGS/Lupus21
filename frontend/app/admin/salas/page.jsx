import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDoorOpen } from "@fortawesome/free-solid-svg-icons";

export default function Salas(){
    return(
        <div>
            <div className="lp-page-head">
                <div>
                    <h1 className="lp-page-title">Salas</h1>
                    <p className="lp-page-sub">Aqui estão todas as salas de jogo criadas no nosso sistema.</p>
                </div>
            </div>

            <div className="card">
                <div className="lp-empty">
                    <div className="lp-empty-icon">
                        <FontAwesomeIcon icon={faDoorOpen} />
                    </div>
                    <h2>Nenhuma sala por aqui ainda</h2>
                    <p>Quando os jogadores criarem salas de Blackjack, elas vão aparecer nesta lista.</p>
                </div>
            </div>
        </div>
    )
}
