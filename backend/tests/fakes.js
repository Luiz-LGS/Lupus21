// [FEITO] tests/fakes.js
// Banco e baralho FALSOS (em memoria) para testar o MesaService sem MySQL e sem internet.
// Eles implementam os mesmos metodos dos repositories/*.js e do utils/deckApi.js.
import SalaEntity from '../entities/salaEntity.js';
import ParticipanteEntity from '../entities/participanteEntity.js';
import UsuarioEntity from '../entities/usuarioEntity.js';

// Carta a partir de um atalho: "AS" = Ás de espadas, "0H" = 10 de copas, "KD" = Rei de ouros...
const NOMES = { A: 'ACE', K: 'KING', Q: 'QUEEN', J: 'JACK', 0: '10' };
const NAIPES = { S: 'SPADES', H: 'HEARTS', D: 'DIAMONDS', C: 'CLUBS' };
export function carta(codigo) {
    const r = codigo[0];
    const valor = r === 'A' ? 11 : ('KQJ0'.includes(r) ? 10 : Number(r));
    return { codigo, imagem: `https://img/${codigo}.png`, valor, naipe: NAIPES[codigo[1]], nome: NOMES[r] ?? r };
}

// Baralho "roteirizado": devolve as cartas na ordem combinada.
export class BaralhoFalso {
    constructor(codigos) { this.fila = codigos.map(carta); this.compras = []; this.falhar = false; this.baralhosCriados = 0; }
    async novoBaralho() { if (this.falhar) throw new Error('sem internet'); this.baralhosCriados++; return 'BARALHO' + this.baralhosCriados; }
    async comprar(id, qtd) {
        if (this.falhar) throw new Error('sem internet');
        if (this.fila.length < qtd) throw new Error('baralho acabou');
        const cartas = this.fila.splice(0, qtd);
        this.compras.push(qtd);
        return cartas;
    }
    adicionar(...codigos) { this.fila.push(...codigos.map(carta)); }
}

// Banco falso. "jogadores": [{ id, nome, saldo }] na ordem da mesa.
export function criarBanco(jogadores, salaId = 1) {
    const db = { part: new Map(), rodadas: [], apostas: [], turnos: [], cartas: [], excluidas: [], seq: 0 };
    const proximo = () => ++db.seq;

    jogadores.forEach((j, i) => adicionarParticipante(db, salaId, j, i + 1));

    db.adicionarJogador = (j) => adicionarParticipante(db, salaId, j, db.part.size + 1);
    db.sairDaSala = (usuarioId) => { for (const p of db.part.values()) if (p.usuarioId === usuarioId) p.ativo = false; };
    db.saldoDe = (usuarioId) => [...db.part.values()].find(p => p.usuarioId === usuarioId).saldo;
    db.turnosDe = (rodadaId, usuarioId) => {
        const parId = usuarioId === null ? null : [...db.part.values()].find(p => p.usuarioId === usuarioId).parId;
        return db.turnos.filter(t => t.rodadaId === rodadaId && t.parId === parId);
    };

    db.repos = {
        sala: { obterPorId: async (id) => id === salaId ? new SalaEntity(id, 'Sala de Teste', 'ABC123', new UsuarioEntity(1)) : null },
        participante: {
            listarAtivosDaSala: async () => [...db.part.values()].filter(p => p.ativo).sort((a, b) => a.ordem - b.ordem)
                .map(p => new ParticipanteEntity(p.parId, null, null, p.ordem, p.saldo, new SalaEntity(salaId), new UsuarioEntity(p.usuarioId, p.nome, p.nome + '@x.com'))),
            atualizarSaldo: async (parId, delta) => { db.part.get(parId).saldo += delta; return true; }
        },
        rodada: {
            registrarEstouro: async (id, turnoId, parId, soma, aposta) => {
                const turno = db.turnos.find(t => t.id === turnoId && t.rodadaId === id && t.parId === parId);
                if (turno.status === 'Estourou') return false;
                db.part.get(parId).saldo -= aposta;
                turno.soma = soma;
                turno.status = 'Estourou';
                return true;
            },
            liquidar: async (id, pagamentos, turnoDealerId, somaDealer, statusDealer) => {
                for (const p of pagamentos) {
                    const turno = db.turnos.find(t => t.id === p.turnoId);
                    if (turno.status === 'Estourou') continue;
                    db.part.get(p.parId).saldo += p.variacao;
                    turno.soma = p.soma;
                    turno.status = p.status;
                }
                const dealer = db.turnos.find(t => t.id === turnoDealerId);
                dealer.soma = somaDealer;
                dealer.status = statusDealer;
                db.rodadas.find(r => r.id === id).fim = true;
            },
            cadastrar: async (r) => { r.id = proximo(); db.rodadas.push({ id: r.id, baralho: r.codigoBaralho, fim: false }); return true; },
            finalizar: async (id) => { db.rodadas.find(r => r.id === id).fim = true; return true; },
            contarDaSala: async () => db.rodadas.length
        },
        aposta: {
            cadastrar: async (a) => { a.id = proximo(); db.apostas.push({ id: a.id, valor: a.valor, parId: a.participante.id, rodadaId: a.rodada.id }); return true; },
            excluir: async (id) => { db.excluidas.push(id); db.apostas = db.apostas.filter(a => a.id !== id); return true; }
        },
        turno: {
            cadastrar: async (t) => { t.id = proximo(); db.turnos.push({ id: t.id, soma: t.somaCartas, status: t.status, parId: t.participante ? t.participante.id : null, rodadaId: t.rodada.id }); return true; },
            atualizar: async (t) => { const x = db.turnos.find(y => y.id === t.id); x.soma = t.somaCartas; x.status = t.status; return true; }
        },
        carta: {
            cadastrar: async (c) => { c.id = proximo(); db.cartas.push({ id: c.id, codigo: c.codigo, ordem: c.ordem, visivel: c.visivel, parId: c.participante ? c.participante.id : null, rodadaId: c.rodada.id }); return true; },
            revelar: async (id) => { db.cartas.find(c => c.id === id).visivel = 'S'; return true; }
        }
    };
    return db;
}

function adicionarParticipante(db, salaId, j, ordem) {
    const parId = 100 + db.part.size + 1;
    db.part.set(parId, { parId, usuarioId: j.id, nome: j.nome, ordem, saldo: j.saldo ?? 1000, ativo: true });
}

export const esperar = async (condicao, ms = 2000) => {
    const limite = Date.now() + ms;
    while (!condicao()) {
        if (Date.now() > limite) throw new Error('tempo esgotado esperando a condicao');
        await new Promise(r => setTimeout(r, 5));
    }
};
