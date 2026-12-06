import Database from './database.js';

// [FEITO] Roda ao ligar o servidor e avisa, de forma clara, se o banco ainda nao tem as
// alteracoes do jogo (assim ninguem perde tempo com um erro de SQL no meio da partida).
export default async function verificarBanco() {
    const banco = new Database();
    const problemas = [];

    const turno = await banco.ExecutaComando("show columns from tb_turno like 'tur_status'");
    if (!String(turno[0]?.Type ?? '').includes('Empatou')) {
        problemas.push("tb_turno.tur_status nao tem o valor 'Empatou'");
    }
    const perfil = await banco.ExecutaComando("show columns from tb_usuario like 'per_id'");
    if (perfil.length === 0) {
        problemas.push('tb_usuario nao tem a coluna per_id (rode sql/adicionar-perfil.sql)');
    }

    if (problemas.length > 0) {
        console.error('\n[banco] ATENCAO: o banco esta desatualizado:');
        problemas.forEach(p => console.error('  - ' + p));
        console.error('[banco] Rode o script sql/migracao-jogo.sql no MySQL Workbench e reinicie o servidor.\n');
    } else {
        console.log('[banco] estrutura OK.');
    }
}
