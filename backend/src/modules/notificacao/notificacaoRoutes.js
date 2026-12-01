const express = require('express');
const supabase = require('../../shared/supabase');
const { verificarToken } = require('../../config/authMiddleware');

const router = express.Router();
const perfisPermitidos = verificarToken(['ADMIN', 'RECEP', 'VET']);

router.get('/notificacoes', perfisPermitidos, async (req, res) => {
  let query = supabase.from('notificacoes')
    .select('*, tutores(id, nome, telefone), animais(id, nome)')
    .order('agendada_para', { ascending: true });
  if (req.query.status) query = query.eq('status', req.query.status);
  if (req.query.tipo) query = query.eq('tipo', req.query.tipo);
  const { data, error } = await query;
  if (error) return res.status(500).json({ erro: error.message });
  res.json(data);
});

router.post('/notificacoes', perfisPermitidos, async (req, res) => {
  const { tutor_id, animal_id, consulta_id, tipo, mensagem, agendada_para } = req.body;
  if (!tutor_id || !['CONSULTA', 'VACINA'].includes(tipo) || !mensagem?.trim() || !agendada_para) {
    return res.status(400).json({ erro: 'Tutor, tipo, mensagem e data de envio são obrigatórios.' });
  }
  const scheduledAt = new Date(agendada_para);
  if (Number.isNaN(scheduledAt.getTime())) return res.status(400).json({ erro: 'Data de envio inválida.' });

  const { data, error } = await supabase.from('notificacoes').insert([{
    tutor_id,
    animal_id: animal_id || null,
    consulta_id: consulta_id || null,
    tipo,
    mensagem: mensagem.trim(),
    agendada_para: scheduledAt.toISOString(),
  }]).select().single();
  if (error) return res.status(400).json({ erro: error.message });
  res.status(201).json({
    ...data,
    aviso: 'Lembrete registrado na fila. O envio externo requer configuração de provedor de mensagens.',
  });
});

module.exports = router;
