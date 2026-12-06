import { NextResponse } from "next/server"

// =====================================================================
// [AULA] proxy.js = "Middleware para validar a navegacao das paginas" (requisito do enunciado).
// E o mesmo arquivo do professor (client/proxy.js): roda ANTES de a pagina abrir e, se nao
// existir o cookie do JWT, manda o visitante para o /login.
//
// [FEITO] Adaptado para o Lupus21: o cookie se chama "Lupus-21" e as rotas protegidas sao
// as da area restrita (/salas, /mesa e /admin). Paginas publicas (/, /login, /cadastro,
// /regras) nao estao no matcher, entao qualquer pessoa pode abrir.
//
// OBS: aqui so verificamos se o cookie EXISTE. Quem valida de verdade a assinatura do token
// e o backend (AuthMiddleware). Se o cookie estiver vencido/falso, a primeira chamada a API
// retorna 401 e o Context API (context/userContext.jsx) leva o usuario de volta ao login.
// =====================================================================
export function proxy(request) {
    //logica para validar as navegacoes
    if(!request.cookies.get("Lupus-21")) {
        return NextResponse.redirect(new URL("/login", request.url));
    }
}

export const config = {
    matcher: ["/salas/:path*", "/mesa/:path*", "/admin/:path*"]
}
