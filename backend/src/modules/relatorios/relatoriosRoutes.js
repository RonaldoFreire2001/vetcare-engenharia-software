const express = require('express');
const supabase = require('../../shared/supabase');
const { verificarToken } = require('../../config/authMiddleware');

const router = express.Router();
const acessoRelatorios = verificarToken(['ADMIN']);

router.get('/relatorios/:tipo', acessoRelatorios, async (req, res) => {
  const { inicio, fim } = req.query;
  const types = ['atendimentos', 'animais', 'consultas', 'financeiro'];
  if (!types.includes(req.params.tipo)) {
    return res.status(400).json({ erro: `Tipo inválido. Escolha: ${types.join(', ')}.` });
  }
  const from = inicio ? `${inicio}T00:00:00` : new Date(new Date().getFullYear(), 0, 1).toISOString();
  const to = fim ? `${fim}T23:59:59.999` : new Date().toISOString();

  if (req.params.tipo === 'animais') {
    const { data, error } = await supabase.from('animais')
      .select('id, nome, especie, raca, tutor_id, tutores(nome)').order('nome');
    if (error) return res.status(500).json({ erro: error.message });
    return res.json({ periodo: { inicio: from, fim: to }, total: data.length, itens: data });
  }

  if (req.params.tipo === 'consultas') {
    const { data, error } = await supabase.from('consultas')
      .select('id, data_hora, tipo, status, veterinario_id, animal_id')
      .gte('data_hora', from).lte('data_hora', to).order('data_hora');
    if (error) return res.status(500).json({ erro: error.message });
    return res.json({ periodo: { inicio: from, fim: to }, total: data.length, por_status: countBy(data, 'status'), itens: data });
  }

  const table = req.params.tipo === 'atendimentos' ? 'atendimentos' : 'pagamentos';
  const dateColumn = req.params.tipo === 'atendimentos' ? 'created_at' : 'created_at';
  const columns = req.params.tipo === 'atendimentos'
    ? 'id, consulta_id, animal_id, veterinario_id, status, created_at, concluded_at'
    : '*';
  const { data, error } = await supabase.from(table).select(columns)
    .gte(dateColumn, from).lte(dateColumn, to).order(dateColumn, { ascending: false });
  if (error) return res.status(500).json({ erro: error.message });
  if (req.params.tipo === 'financeiro') {
    const paid = data.filter((item) => item.status === 'PAGO');
    return res.json({
      periodo: { inicio: from, fim: to },
      quantidade: data.length,
      recebido: paid.reduce((sum, item) => sum + Number(item.valor), 0),
      pendente: data.filter((item) => item.status === 'PENDENTE').reduce((sum, item) => sum + Number(item.valor), 0),
      itens: data,
    });
  }
  res.json({ periodo: { inicio: from, fim: to }, total: data.length, itens: data });
});

function countBy(items, key) {
  return items.reduce((counts, item) => {
    counts[item[key] || 'SEM_STATUS'] = (counts[item[key] || 'SEM_STATUS'] || 0) + 1;
    return counts;
  }, {});
}

module.exports = router;
