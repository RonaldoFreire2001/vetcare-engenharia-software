const express = require('express');
const supabase = require('../../shared/supabase');
const { verificarToken } = require('../../config/authMiddleware');

const router = express.Router();
const somenteVeterinario = verificarToken(['VET']);

router.post('/atendimentos', somenteVeterinario, async (req, res) => {
  const { consulta_id, queixa, anamnese, exame_fisico, diagnostico, conduta, peso, temperatura, frequencia_cardiaca } = req.body;
  if (!consulta_id || !queixa?.trim()) return res.status(400).json({ erro: 'Consulta e queixa são obrigatórias.' });

  const { data: consulta, error: consultaError } = await supabase
    .from('consultas')
    .select('id, animal_id, veterinario_id, status')
    .eq('id', consulta_id)
    .single();
  if (consultaError || !consulta) return res.status(404).json({ erro: 'Consulta não encontrada.' });
  if (String(consulta.veterinario_id) !== String(req.usuario.id)) {
    return res.status(403).json({ erro: 'Somente o veterinário responsável pode registrar este atendimento.' });
  }
  if (consulta.status === 'CANCELADA') return res.status(409).json({ erro: 'Não é possível atender uma consulta cancelada.' });
  const auditError = await auditAction(req, consulta.animal_id, 'REGISTRAR_ATENDIMENTO');
  if (auditError) return res.status(500).json({ erro: auditError });

  const { data, error } = await supabase.from('atendimentos').insert([{
    consulta_id,
    animal_id: consulta.animal_id,
    veterinario_id: req.usuario.id,
    queixa: queixa.trim(),
    anamnese,
    exame_fisico,
    diagnostico,
    conduta,
    peso: peso ?? null,
    temperatura: temperatura ?? null,
    frequencia_cardiaca: frequencia_cardiaca ?? null,
  }]).select().single();
  if (error) return res.status(400).json({ erro: error.message });
  res.status(201).json(data);
});

router.get('/animais/:id/prontuario', somenteVeterinario, async (req, res) => {
  const { data: animal, error: animalError } = await supabase
    .from('animais')
    .select('id, nome, especie, raca, idade, peso, tutor_id, tutores(id, nome, telefone)')
    .eq('id', req.params.id)
    .single();
  if (animalError || !animal) return res.status(404).json({ erro: 'Animal não encontrado.' });

  const auditError = await auditAction(req, req.params.id, 'CONSULTA_PRONTUARIO');
  if (auditError) return res.status(500).json({ erro: auditError });

  const [attendances, vaccinations] = await Promise.all([
    supabase.from('atendimentos').select('*, prescricoes(*)').eq('animal_id', req.params.id).order('created_at', { ascending: false }),
    supabase.from('vacinacoes').select('*').eq('animal_id', req.params.id).order('data_aplicacao', { ascending: false }),
  ]);
  if (attendances.error) return res.status(500).json({ erro: attendances.error.message });
  if (vaccinations.error) return res.status(500).json({ erro: vaccinations.error.message });
  res.json({ animal, atendimentos: attendances.data, vacinacoes: vaccinations.data });
});

router.post('/vacinacoes', somenteVeterinario, async (req, res) => {
  const { animal_id, atendimento_id, nome, lote, data_aplicacao, proxima_dose, observacoes } = req.body;
  if (!animal_id || !nome?.trim()) return res.status(400).json({ erro: 'Animal e vacina são obrigatórios.' });
  const auditError = await auditAction(req, animal_id, 'REGISTRAR_VACINACAO');
  if (auditError) return res.status(500).json({ erro: auditError });
  const { data, error } = await supabase.from('vacinacoes').insert([{
    animal_id, atendimento_id: atendimento_id || null, nome: nome.trim(), lote: lote || null,
    data_aplicacao: data_aplicacao || new Date().toISOString().slice(0, 10),
    proxima_dose: proxima_dose || null, observacoes: observacoes || null, veterinario_id: req.usuario.id,
  }]).select().single();
  if (error) return res.status(400).json({ erro: error.message });
  res.status(201).json(data);
});

router.get('/animais/:id/vacinacoes', somenteVeterinario, async (req, res) => {
  const auditError = await auditAction(req, req.params.id, 'CONSULTAR_VACINACOES');
  if (auditError) return res.status(500).json({ erro: auditError });
  const { data, error } = await supabase.from('vacinacoes').select('*').eq('animal_id', req.params.id).order('data_aplicacao', { ascending: false });
  if (error) return res.status(500).json({ erro: error.message });
  res.json(data);
});

router.post('/prescricoes', somenteVeterinario, async (req, res) => {
  const { atendimento_id, medicamento, instrucoes, observacoes } = req.body;
  if (!atendimento_id || !medicamento?.trim() || !instrucoes?.trim()) {
    return res.status(400).json({ erro: 'Atendimento, medicamento e instruções são obrigatórios.' });
  }
  const { data: attendance, error: attendanceError } = await supabase.from('atendimentos')
    .select('id, veterinario_id, animal_id').eq('id', atendimento_id).single();
  if (attendanceError || !attendance) return res.status(404).json({ erro: 'Atendimento não encontrado.' });
  if (String(attendance.veterinario_id) !== String(req.usuario.id)) {
    return res.status(403).json({ erro: 'Somente o veterinário responsável pode emitir a prescrição.' });
  }
  const auditError = await auditAction(req, attendance.animal_id, 'EMITIR_PRESCRICAO');
  if (auditError) return res.status(500).json({ erro: auditError });
  const { data, error } = await supabase.from('prescricoes').insert([{
    atendimento_id, medicamento: medicamento.trim(), instrucoes: instrucoes.trim(),
    observacoes: observacoes || null, veterinario_id: req.usuario.id,
  }]).select().single();
  if (error) return res.status(400).json({ erro: error.message });
  res.status(201).json(data);
});

router.get('/atendimentos/:id/prescricoes', somenteVeterinario, async (req, res) => {
  const { data: attendance, error: attendanceError } = await supabase.from('atendimentos')
    .select('animal_id').eq('id', req.params.id).single();
  if (attendanceError || !attendance) return res.status(404).json({ erro: 'Atendimento não encontrado.' });
  const auditError = await auditAction(req, attendance.animal_id, 'CONSULTAR_PRESCRICOES');
  if (auditError) return res.status(500).json({ erro: auditError });
  const { data, error } = await supabase.from('prescricoes').select('*')
    .eq('atendimento_id', req.params.id).order('emitida_em', { ascending: false });
  if (error) return res.status(500).json({ erro: error.message });
  res.json(data);
});

router.patch('/atendimentos/:id/concluir', somenteVeterinario, async (req, res) => {
  const { data: attendance, error: attendanceError } = await supabase.from('atendimentos')
    .select('animal_id').eq('id', req.params.id).eq('veterinario_id', req.usuario.id).single();
  if (attendanceError || !attendance) return res.status(404).json({ erro: 'Atendimento não encontrado.' });
  const auditError = await auditAction(req, attendance.animal_id, 'CONCLUIR_ATENDIMENTO');
  if (auditError) return res.status(500).json({ erro: auditError });
  const { data, error } = await supabase.from('atendimentos')
    .update({ status: 'CONCLUIDO', concluded_at: new Date().toISOString() })
    .eq('id', req.params.id).eq('veterinario_id', req.usuario.id).select().single();
  if (error) return res.status(400).json({ erro: error.message });
  res.json(data);
});

async function auditAction(req, animalId, action) {
  const { error } = await supabase.from('auditoria_prontuarios').insert([{
    usuario_id: req.usuario.id,
    animal_id: animalId,
    acao: action,
  }]);
  return error ? `Não foi possível registrar auditoria clínica: ${error.message}` : null;
}

module.exports = router;
