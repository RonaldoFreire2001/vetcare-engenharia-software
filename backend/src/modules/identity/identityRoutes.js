const express = require('express');
const jwt = require('jsonwebtoken');
const supabase = require('../../shared/supabase');
const { hashPassword, verifyPassword } = require('../../shared/passwords');
const { verificarToken } = require('../../config/authMiddleware');
const router = express.Router();
const somenteAdmin = verificarToken(['ADMIN']);

router.post('/login', async (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  const senha = req.body.senha;
  if (!email || typeof senha !== 'string' || !senha) {
    return res.status(400).json({ erro: 'Informe e-mail e senha.' });
  }
  const { data: usuario, error } = await supabase
    .from('usuarios')
    .select('id, nome, email, perfil, crmv, senha')
    .eq('email', email)
    .maybeSingle();

  if (error) {
    console.error('Falha ao consultar usuário durante login:', error.message);
    return res.status(500).json({ erro: 'Não foi possível validar o login no banco de dados.' });
  }
  if (!usuario || !(await verifyPassword(senha, usuario.senha))) {
    return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
  }
  if (!usuario.senha.startsWith('scrypt$')) {
    const hashedPassword = await hashPassword(senha);
    const { error: updateError } = await supabase.from('usuarios')
      .update({ senha: hashedPassword }).eq('id', usuario.id);
    if (updateError) return res.status(500).json({ erro: 'Não foi possível atualizar a segurança da senha.' });
  }
  const token = jwt.sign(
    { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  res.json({ token, usuario });
});

router.get('/veterinarios', verificarToken(), async (req, res) => {
  const { data, error } = await supabase
    .from('usuarios')
    .select('id, nome, email, crmv, especialidade')
    .eq('perfil', 'VET');
  if (error) return res.status(500).json({ erro: error.message });
  res.json(data);
});

router.post('/veterinarios', somenteAdmin, async (req, res) => {
  const { nome, email, senha, crmv, especialidade } = req.body;
  if (!nome?.trim() || !email?.trim() || typeof senha !== 'string' || senha.length < 8 || !crmv?.trim() || !especialidade?.trim()) {
    return res.status(400).json({ erro: 'Nome, e-mail, senha, CRMV e especialidade são obrigatórios.' });
  }
  const { data, error } = await supabase.from('usuarios').insert([{
    nome: nome.trim(), email: email.trim().toLowerCase(), senha: await hashPassword(senha), perfil: 'VET',
    crmv: crmv.trim(), especialidade: especialidade.trim(),
  }]).select('id, nome, email, perfil, crmv, especialidade').single();
  if (error) return res.status(400).json({ erro: error.message });
  res.status(201).json(data);
});

router.patch('/veterinarios/:id', somenteAdmin, async (req, res) => {
  const { nome, email, senha, crmv, especialidade } = req.body;
  const changes = {};
  if (nome !== undefined) changes.nome = nome.trim();
  if (email !== undefined) changes.email = email.trim().toLowerCase();
  if (senha !== undefined) {
    if (typeof senha !== 'string' || senha.length < 8) return res.status(400).json({ erro: 'A senha deve ter no mínimo 8 caracteres.' });
    changes.senha = await hashPassword(senha);
  }
  if (crmv !== undefined) changes.crmv = crmv.trim();
  if (especialidade !== undefined) changes.especialidade = especialidade.trim();
  const { data, error } = await supabase.from('usuarios').update(changes)
    .eq('id', req.params.id).eq('perfil', 'VET').select('id, nome, email, perfil, crmv, especialidade').single();
  if (error) return res.status(400).json({ erro: error.message });
  res.json(data);
});

router.delete('/veterinarios/:id', somenteAdmin, async (req, res) => {
  const { error } = await supabase.from('usuarios').delete().eq('id', req.params.id).eq('perfil', 'VET');
  if (error) return res.status(400).json({ erro: error.message });
  res.status(204).end();
});

router.get('/veterinarios/:id/disponibilidades', verificarToken(['ADMIN', 'VET']), async (req, res) => {
  if (req.usuario.perfil === 'VET' && String(req.usuario.id) !== String(req.params.id)) {
    return res.status(403).json({ erro: 'Veterinários só podem consultar a própria disponibilidade.' });
  }
  const { data, error } = await supabase.from('disponibilidades_veterinarios')
    .select('*').eq('veterinario_id', req.params.id).order('dia_semana').order('inicio');
  if (error) return res.status(500).json({ erro: error.message });
  res.json(data);
});

router.post('/veterinarios/:id/disponibilidades', verificarToken(['ADMIN', 'VET']), async (req, res) => {
  if (req.usuario.perfil === 'VET' && String(req.usuario.id) !== String(req.params.id)) {
    return res.status(403).json({ erro: 'Veterinários só podem alterar a própria disponibilidade.' });
  }
  const { dia_semana, inicio, fim } = req.body;
  if (!Number.isInteger(Number(dia_semana)) || Number(dia_semana) < 0 || Number(dia_semana) > 6 ||
      !/^\d{2}:\d{2}$/.test(inicio || '') || !/^\d{2}:\d{2}$/.test(fim || '') || inicio >= fim) {
    return res.status(400).json({ erro: 'Informe dia da semana e horários válidos (início anterior ao fim).' });
  }
  const { data, error } = await supabase.from('disponibilidades_veterinarios').insert([{
    veterinario_id: req.params.id, dia_semana: Number(dia_semana), inicio, fim,
  }]).select().single();
  if (error) return res.status(400).json({ erro: error.message });
  res.status(201).json(data);
});

router.delete('/veterinarios/:id/disponibilidades/:disponibilidadeId', verificarToken(['ADMIN', 'VET']), async (req, res) => {
  if (req.usuario.perfil === 'VET' && String(req.usuario.id) !== String(req.params.id)) {
    return res.status(403).json({ erro: 'Veterinários só podem alterar a própria disponibilidade.' });
  }
  const { error } = await supabase.from('disponibilidades_veterinarios')
    .delete().eq('id', req.params.disponibilidadeId).eq('veterinario_id', req.params.id);
  if (error) return res.status(400).json({ erro: error.message });
  res.status(204).end();
});

router.get('/usuarios', somenteAdmin, async (req, res) => {
  const { data, error } = await supabase.from('usuarios')
    .select('id, nome, email, perfil, crmv, especialidade').order('nome');
  if (error) return res.status(500).json({ erro: error.message });
  res.json(data);
});

router.post('/usuarios', somenteAdmin, async (req, res) => {
  const { nome, email, senha, perfil, crmv, especialidade } = req.body;
  if (!nome?.trim() || !email?.trim() || typeof senha !== 'string' || senha.length < 8 ||
      !['ADMIN', 'RECEP', 'VET'].includes(perfil)) {
    return res.status(400).json({ erro: 'Nome, e-mail, senha com no mínimo 8 caracteres e perfil válido são obrigatórios.' });
  }
  if (perfil === 'VET' && !crmv?.trim()) return res.status(400).json({ erro: 'CRMV é obrigatório para veterinários.' });
  if (perfil === 'VET' && !especialidade?.trim()) return res.status(400).json({ erro: 'Especialidade é obrigatória para veterinários.' });
  const { data, error } = await supabase.from('usuarios').insert([{
    nome: nome.trim(), email: email.trim().toLowerCase(), senha: await hashPassword(senha), perfil,
    crmv: crmv || null, especialidade: especialidade || null,
  }]).select('id, nome, email, perfil, crmv, especialidade').single();
  if (error) return res.status(400).json({ erro: error.message });
  res.status(201).json(data);
});

router.patch('/usuarios/:id', somenteAdmin, async (req, res) => {
  const { nome, email, senha, perfil, crmv, especialidade } = req.body;
  const changes = {};
  if (nome !== undefined) changes.nome = nome.trim();
  if (email !== undefined) changes.email = email.trim().toLowerCase();
  if (senha !== undefined) {
    if (typeof senha !== 'string' || senha.length < 8) return res.status(400).json({ erro: 'A senha deve ter no mínimo 8 caracteres.' });
    changes.senha = await hashPassword(senha);
  }
  if (perfil !== undefined) {
    if (!['ADMIN', 'RECEP', 'VET'].includes(perfil)) return res.status(400).json({ erro: 'Perfil inválido.' });
    changes.perfil = perfil;
  }
  if (crmv !== undefined) changes.crmv = crmv || null;
  if (especialidade !== undefined) changes.especialidade = especialidade || null;
  if (!Object.keys(changes).length) return res.status(400).json({ erro: 'Informe ao menos um campo para atualizar.' });
  const { data: current, error: currentError } = await supabase.from('usuarios')
    .select('perfil, crmv, especialidade').eq('id', req.params.id).single();
  if (currentError || !current) return res.status(404).json({ erro: 'Usuário não encontrado.' });
  const finalProfile = changes.perfil || current.perfil;
  const finalCrmv = changes.crmv === undefined ? current.crmv : changes.crmv;
  const finalSpecialty = changes.especialidade === undefined ? current.especialidade : changes.especialidade;
  if (finalProfile === 'VET' && !finalCrmv?.trim()) return res.status(400).json({ erro: 'CRMV é obrigatório para veterinários.' });
  if (finalProfile === 'VET' && !finalSpecialty?.trim()) return res.status(400).json({ erro: 'Especialidade é obrigatória para veterinários.' });
  const { data, error } = await supabase.from('usuarios').update(changes)
    .eq('id', req.params.id).select('id, nome, email, perfil, crmv, especialidade').single();
  if (error) return res.status(400).json({ erro: error.message });
  res.json(data);
});

router.delete('/usuarios/:id', somenteAdmin, async (req, res) => {
  if (String(req.usuario.id) === String(req.params.id)) return res.status(400).json({ erro: 'Não é possível excluir a própria conta.' });
  const { error } = await supabase.from('usuarios').delete().eq('id', req.params.id);
  if (error) return res.status(400).json({ erro: error.message });
  res.status(204).end();
});

router.post('/recuperar-senha', (req, res) => {
  res.status(501).json({ erro: 'Recuperação indisponível: configure um provedor de e-mail transacional antes de habilitar o envio seguro.' });
});

module.exports = router;