const express = require('express');
const supabase = require('../../shared/supabase');
const { verificarToken } = require('../../config/authMiddleware');

const router = express.Router();
const perfisFinanceiros = verificarToken(['ADMIN', 'RECEP']);

router.get('/pagamentos', perfisFinanceiros, async (req, res) => {
  let query = supabase.from('pagamentos')
    .select('*, tutores(id, nome), consultas(id, data_hora, tipo)')
    .order('created_at', { ascending: false });
  if (req.query.status) query = query.eq('status', req.query.status);
  if (req.query.inicio) query = query.gte('created_at', `${req.query.inicio}T00:00:00`);
  if (req.query.fim) query = query.lte('created_at', `${req.query.fim}T23:59:59.999`);
  const { data, error } = await query;
  if (error) return res.status(500).json({ erro: error.message });
  res.json(data);
});

router.post('/pagamentos', perfisFinanceiros, async (req, res) => {
  const { consulta_id, tutor_id, valor, metodo, status = 'PAGO', descricao } = req.body;
  const amount = Number(valor);
  const methods = ['DINHEIRO', 'PIX', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'TRANSFERENCIA'];
  if (!Number.isFinite(amount) || amount <= 0 || !methods.includes(metodo)) {
    return res.status(400).json({ erro: 'Informe um valor positivo e um método de pagamento válido.' });
  }
  if (!consulta_id && !tutor_id) return res.status(400).json({ erro: 'Vincule o pagamento a uma consulta ou tutor.' });
  if (consulta_id) {
    const { data: appointment, error: appointmentError } = await supabase.from('consultas')
      .select('id').eq('id', consulta_id).single();
    if (appointmentError || !appointment) return res.status(404).json({ erro: 'Consulta não encontrada.' });
  }
  if (tutor_id) {
    const { data: tutor, error: tutorError } = await supabase.from('tutores').select('id').eq('id', tutor_id).single();
    if (tutorError || !tutor) return res.status(404).json({ erro: 'Tutor não encontrado.' });
  }
  const { data, error } = await supabase.from('pagamentos').insert([{
    consulta_id: consulta_id || null,
    tutor_id: tutor_id || null,
    valor: amount,
    metodo,
    status,
    descricao: descricao || null,
    pago_em: status === 'PAGO' ? new Date().toISOString() : null,
    registrado_por: req.usuario.id,
  }]).select().single();
  if (error) return res.status(400).json({ erro: error.message });
  res.status(201).json(data);
});

router.get('/financeiro/dashboard', perfisFinanceiros, async (req, res) => {
  const now = new Date();
  const start = req.query.inicio || new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const end = req.query.fim || now.toISOString();
  const { data, error } = await supabase.from('pagamentos')
    .select('id, valor, status, metodo, pago_em')
    .gte('created_at', start).lte('created_at', end);
  if (error) return res.status(500).json({ erro: error.message });
  const payments = data || [];
  const paid = payments.filter((payment) => payment.status === 'PAGO');
  res.json({
    periodo: { inicio: start, fim: end },
    total_recebido: paid.reduce((sum, payment) => sum + Number(payment.valor), 0),
    total_pendente: payments.filter((payment) => payment.status === 'PENDENTE')
      .reduce((sum, payment) => sum + Number(payment.valor), 0),
    quantidade_pagamentos: payments.length,
    por_metodo: paid.reduce((totals, payment) => {
      totals[payment.metodo] = (totals[payment.metodo] || 0) + Number(payment.valor);
      return totals;
    }, {}),
  });
});

module.exports = router;
