const express = require('express');
const supabase = require('../../shared/supabase');
const { verificarToken } = require('../../config/authMiddleware');
const { getAgenda, setAgenda, invalidateAgenda } = require('../../shared/agendaCache');
const {
  APPOINTMENT_SLOT_ERROR,
  isDate,
  isDateTime,
  isAppointmentSlot,
  conflictRange,
  nextDate,
  startOfWeek,
} = require('../../shared/agendaRules');
const router = express.Router();

router.get('/agenda', verificarToken(), async (req, res) => {
  const day = req.query.data || req.query.dia;
  const week = req.query.semana;
  const veterinarian = req.query.veterinario || req.query.profissional;
  if (day && week) return res.status(400).json({ erro: 'Escolha o filtro por dia ou por semana, não ambos.' });
  if (day && !isDate(day)) return res.status(400).json({ erro: 'Use uma data válida no formato AAAA-MM-DD.' });
  if (week && !isDate(week)) return res.status(400).json({ erro: 'Use uma data válida para o início da semana.' });
  const key = JSON.stringify({ day, week, veterinarian });
  const cached = getAgenda(key);
  if (cached) return res.json(cached);

  let query = supabase
    .from('consultas')
    .select(`
      id, data_hora, tipo, status,
      animais ( id, nome, especie, raca, tutores ( nome, telefone ) ),
      usuarios ( id, nome, crmv )
    `)
    .order('data_hora', { ascending: true });

  if (day) {
    query = query.gte('data_hora', `${day}T00:00:00`).lt('data_hora', nextDate(day));
  } else if (week) {
    const start = startOfWeek(week);
    query = query.gte('data_hora', `${start}T00:00:00`).lt('data_hora', nextDate(start, 7));
  }
  if (veterinarian) query = query.eq('veterinario_id', veterinarian);

  const { data: consultas, error } = await query;
  if (error) return res.status(500).json({ erro: error.message });
  setAgenda(key, consultas);
  res.json(consultas);
});

router.post('/consultas', verificarToken(['ADMIN', 'RECEP', 'VET']), async (req, res) => {
  const { animal_id, veterinario_id, data_hora, tipo } = req.body;
  if (!animal_id || !veterinario_id || !tipo?.trim() || !isDateTime(data_hora)) {
    return res.status(400).json({ erro: 'Animal, veterinário, tipo e data/hora válidos são obrigatórios.' });
  }
  if (!isAppointmentSlot(data_hora)) return res.status(400).json({ erro: APPOINTMENT_SLOT_ERROR });
  const { data: vet, error: vetError } = await supabase.from('usuarios')
    .select('id').eq('id', veterinario_id).eq('perfil', 'VET').single();
  if (vetError || !vet) return res.status(400).json({ erro: 'Veterinário não encontrado.' });
  const { data: animal, error: animalError } = await supabase.from('animais')
    .select('id, tutor_id').eq('id', animal_id).single();
  if (animalError || !animal || !animal.tutor_id) return res.status(400).json({ erro: 'Animal ou vínculo com tutor inválido.' });

  const range = conflictRange(data_hora);
  const { data: conflitos, error: conflictError } = await supabase
    .from('consultas')
    .select('id')
    .eq('veterinario_id', veterinario_id)
    .gt('data_hora', range.start)
    .lt('data_hora', range.end)
    .neq('status', 'CANCELADA');
  if (conflictError) return res.status(500).json({ erro: conflictError.message });
  if (conflitos?.length) {
    return res.status(409).json({ erro: 'Conflito de horário: este veterinário já possui consulta nesse horário.' });
  }

  const { data, error } = await supabase
    .from('consultas')
    .insert([{ animal_id, veterinario_id, data_hora, tipo, status: 'CONFIRMADA' }])
    .select()
    .single();

  if (error?.code === '23P01') return res.status(409).json({ erro: 'Conflito de horário: este veterinário já possui consulta nesse intervalo.' });
  if (error) return res.status(400).json({ erro: error.message });
  invalidateAgenda();
  res.status(201).json(data);
});

router.patch('/consultas/:id', verificarToken(['ADMIN', 'RECEP', 'VET']), async (req, res) => {
  const { data_hora, veterinario_id, animal_id, tipo } = req.body;
  if (!data_hora && !veterinario_id && !animal_id && !tipo) {
    return res.status(400).json({ erro: 'Informe ao menos um campo para atualizar.' });
  }
  if (data_hora && !isDateTime(data_hora)) return res.status(400).json({ erro: 'Data/hora inválida.' });
  const { data: current, error: currentError } = await supabase.from('consultas')
    .select('id, data_hora, veterinario_id, status').eq('id', req.params.id).single();
  if (currentError || !current) return res.status(404).json({ erro: 'Consulta não encontrada.' });

  const nextVeterinarian = veterinario_id || current.veterinario_id;
  const nextDateTime = data_hora || current.data_hora;
  if ((data_hora || veterinario_id) && !isAppointmentSlot(nextDateTime)) {
    return res.status(400).json({ erro: APPOINTMENT_SLOT_ERROR });
  }
  if (veterinario_id) {
    const { data: vet, error: vetError } = await supabase.from('usuarios')
      .select('id').eq('id', veterinario_id).eq('perfil', 'VET').single();
    if (vetError || !vet) return res.status(400).json({ erro: 'Veterinário não encontrado.' });
  }
  if (animal_id) {
    const { data: animal, error: animalError } = await supabase.from('animais')
      .select('id, tutor_id').eq('id', animal_id).single();
    if (animalError || !animal?.tutor_id) return res.status(400).json({ erro: 'Animal ou vínculo com tutor inválido.' });
  }
  const range = conflictRange(nextDateTime);
  const { data: conflicts, error: conflictError } = await supabase.from('consultas')
    .select('id').eq('veterinario_id', nextVeterinarian).gt('data_hora', range.start)
    .lt('data_hora', range.end).neq('status', 'CANCELADA').neq('id', req.params.id);
  if (conflictError) return res.status(500).json({ erro: conflictError.message });
  if (conflicts?.length) return res.status(409).json({ erro: 'Conflito de horário: este veterinário já possui consulta nesse intervalo.' });

  const changes = {};
  if (data_hora) changes.data_hora = data_hora;
  if (veterinario_id) changes.veterinario_id = veterinario_id;
  if (animal_id) changes.animal_id = animal_id;
  if (tipo) changes.tipo = tipo;
  const { data, error } = await supabase.from('consultas').update(changes)
    .eq('id', req.params.id).select().single();
  if (error?.code === '23P01') return res.status(409).json({ erro: 'Conflito de horário: este veterinário já possui consulta nesse intervalo.' });
  if (error) return res.status(400).json({ erro: error.message });
  invalidateAgenda();
  res.json(data);
});

router.patch('/consultas/:id/cancelar', verificarToken(['ADMIN', 'RECEP', 'VET']), async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase
    .from('consultas')
    .update({ status: 'CANCELADA' })
    .eq('id', id)
    .select()
    .single();
  if (error) return res.status(400).json({ erro: error.message });
  invalidateAgenda();
  res.json(data);
});

router.delete('/consultas/:id', verificarToken(['ADMIN', 'RECEP', 'VET']), async (req, res) => {
  const { data, error } = await supabase.from('consultas')
    .update({ status: 'CANCELADA' }).eq('id', req.params.id).select().single();
  if (error) return res.status(400).json({ erro: error.message });
  invalidateAgenda();
  res.json(data);
});

module.exports = router;