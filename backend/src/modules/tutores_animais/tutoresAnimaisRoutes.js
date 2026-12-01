const express = require('express');
const supabase = require('../../shared/supabase');
const { verificarToken } = require('../../config/authMiddleware');
const router = express.Router();

// --- TUTORES (REQ 04) ---
router.get('/tutores', verificarToken(), async (req, res) => {
  const { data, error } = await supabase.from('tutores').select('*').order('nome');
  if (error) return res.status(500).json({ erro: error.message });
  res.json(data);
});

router.post('/tutores', verificarToken(['ADMIN', 'RECEP', 'VET']), async (req, res) => {
  const { nome, telefone, email, cpf } = req.body;
  if (!nome?.trim()) return res.status(400).json({ erro: 'Nome do tutor é obrigatório.' });
  const { data, error } = await supabase
    .from('tutores')
    .insert([{ nome, telefone, email, cpf }])
    .select()
    .single();
  if (error) return res.status(400).json({ erro: error.message });
  res.status(201).json(data);
});

router.patch('/tutores/:id', verificarToken(['ADMIN', 'RECEP', 'VET']), async (req, res) => {
  const { nome, telefone, email, cpf } = req.body;
  const changes = {};
  if (nome !== undefined) changes.nome = nome.trim();
  if (telefone !== undefined) changes.telefone = telefone;
  if (email !== undefined) changes.email = email;
  if (cpf !== undefined) changes.cpf = cpf;
  const { data, error } = await supabase.from('tutores').update(changes)
    .eq('id', req.params.id).select().single();
  if (error) return res.status(400).json({ erro: error.message });
  res.json(data);
});

router.delete('/tutores/:id', verificarToken(['ADMIN', 'RECEP']), async (req, res) => {
  const { error } = await supabase.from('tutores').delete().eq('id', req.params.id);
  if (error) return res.status(400).json({ erro: error.message });
  res.status(204).end();
});

// --- ANIMAIS (REQ 05) ---
router.get('/animais', verificarToken(), async (req, res) => {
  const { data, error } = await supabase
    .from('animais')
    .select('*, tutores(id, nome, telefone)')
    .order('nome');
  if (error) return res.status(500).json({ erro: error.message });
  res.json(data);
});

router.post('/animais', verificarToken(['ADMIN', 'RECEP', 'VET']), async (req, res) => {
  const { nome, especie, raca, idade, peso, tutor_id } = req.body;
  if (!nome?.trim() || !especie?.trim() || !tutor_id) {
    return res.status(400).json({ erro: 'Nome, espécie e tutor são obrigatórios.' });
  }
  const { data, error } = await supabase
    .from('animais')
    .insert([{ nome, especie, raca, idade, peso, tutor_id }])
    .select()
    .single();
  if (error) return res.status(400).json({ erro: error.message });
  res.status(201).json(data);
});

router.patch('/animais/:id', verificarToken(['ADMIN', 'RECEP', 'VET']), async (req, res) => {
  const { nome, especie, raca, idade, peso, tutor_id } = req.body;
  const changes = {};
  if (nome !== undefined) changes.nome = nome.trim();
  if (especie !== undefined) changes.especie = especie.trim();
  if (raca !== undefined) changes.raca = raca;
  if (idade !== undefined) changes.idade = idade;
  if (peso !== undefined) changes.peso = peso;
  if (tutor_id !== undefined) changes.tutor_id = tutor_id;
  const { data, error } = await supabase.from('animais').update(changes)
    .eq('id', req.params.id).select().single();
  if (error) return res.status(400).json({ erro: error.message });
  res.json(data);
});

router.delete('/animais/:id', verificarToken(['ADMIN', 'RECEP']), async (req, res) => {
  const { error } = await supabase.from('animais').delete().eq('id', req.params.id);
  if (error) return res.status(400).json({ erro: error.message });
  res.status(204).end();
});

module.exports = router;