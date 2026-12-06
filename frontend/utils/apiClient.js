import toast from "react-hot-toast";

// Mesmo padrao da aula: metodos estaticos e cookie enviado para a API.
export class ApiClient {
    static baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
    static get(endpoint) { return this.requisitar('GET', endpoint); }
    static post(endpoint, body) { return this.requisitar('POST', endpoint, body); }
    static put(endpoint, body) { return this.requisitar('PUT', endpoint, body); }
    static delete(endpoint) { return this.requisitar('DELETE', endpoint); }

    static async requisitar(method, endpoint, body) {
        try {
            const response = await fetch(this.baseUrl + endpoint, {
                method,
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: body === undefined ? undefined : JSON.stringify(body)
            });
            let dados = null;
            try { dados = await response.json(); } catch { /* HTTP 204 */ }
            if (response.ok) return dados ?? { ok: true };
            if (!(response.status === 401 && endpoint === '/login/cookie')) {
                toast.error(dados?.msg || 'Nao foi possivel concluir a requisicao.');
            }
            if (response.status === 401 && /^\/(salas|mesa|admin)(\/|$)/.test(window.location.pathname)) {
                window.location.assign('/login');
            }
        } catch {
            toast.error('Nao foi possivel conectar ao servidor. Confira se o backend esta ligado.');
        }
    }
}
