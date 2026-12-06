import { io } from "socket.io-client";
import { ApiClient } from "./apiClient";

// [FEITO] Requisito: "WebSocket (para os eventos que acontecem no jogo)" tambem no frontend.
// Cria a conexao Socket.IO com o backend. "withCredentials: true" faz o navegador enviar o
// cookie do JWT na conexao (o backend valida o token em sockets/socket.js).
export function criarSocket() {
    return io(ApiClient.baseUrl, { withCredentials: true });
}
