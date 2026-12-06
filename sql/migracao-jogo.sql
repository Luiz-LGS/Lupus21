-- Banco existente: selecione o schema no Workbench. Nao apaga registros.
-- tb_perfil e tb_usuario.per_id ja devem existir (sql/adicionar-perfil.sql).
ALTER TABLE tb_turno MODIFY COLUMN tur_status
  ENUM('Jogando','Estourou','Ganhou','Perdeu','Empatou') NULL;
-- Confira duplicados antes de criar o indice (execute ADD UNIQUE apenas uma vez).
SELECT usu_email, COUNT(*) FROM tb_usuario GROUP BY usu_email HAVING COUNT(*) > 1;
ALTER TABLE tb_usuario ADD UNIQUE INDEX uq_usuario_email (usu_email);
