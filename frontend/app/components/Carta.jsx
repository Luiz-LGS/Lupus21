// [FEITO] Uma carta na mesa. As imagens vem da Deck of Cards API (campo "imagem").
// A carta oculta do dealer chega do backend como { oculta: true } (sem codigo/imagem),
// entao aqui desenhamos o verso.
export default function Carta({ carta }) {
    if (carta.oculta) {
        return <div className="carta-verso" title="Carta oculta do dealer" />
    }
    return <img className="carta" src={carta.imagem} alt={carta.codigo} />
}
