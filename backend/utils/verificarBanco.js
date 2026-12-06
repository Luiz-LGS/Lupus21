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

    const indices = await banco.ExecutaComando("show index from tb_usuario");
    const unicos = new Map();
    for (const indice of indices) {
        if (Number(indice.Non_unique) === 0) {
            if (!unicos.has(indice.Key_name)) unicos.set(indice.Key_name, []);
            unicos.get(indice.Key_name).push(indice);
        }
    }
    if (![...unicos.values()].some(colunas => colunas.length === 1 && colunas[0].Column_name === 'usu_email' && colunas[0].Sub_part == null)) {
        problemas.push('tb_usuario precisa de um indice unico para usu_email');
    }

    if (problemas.length > 0) {
        console.error('\n[banco] ATENCAO: o banco esta desatualizado:');
        problemas.forEach(p => console.error('  - ' + p));
        console.error('[banco] Rode o script sql/migracao-jogo.sql no MySQL Workbench e reinicie o servidor.\n');
        throw new Error('Estrutura do banco desatualizada.');
    } else {
        console.log('[banco] estrutura OK.');
    }
}
