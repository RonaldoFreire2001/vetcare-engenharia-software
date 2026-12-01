const express = require('express');
const cors = require('cors');
require('dotenv').config();

const identityRoutes = require('./modules/identity/identityRoutes');
const tutoresAnimaisRoutes = require('./modules/tutores_animais/tutoresAnimaisRoutes');
const agendamentoRoutes = require('./modules/agendamento/agendamentoRoutes');
const atendimentoRoutes = require('./modules/atendimento-clinico/atendimentoRoutes');
const financeiroRoutes = require('./modules/financeiro/financeiroRoutes');
const notificacaoRoutes = require('./modules/notificacao/notificacaoRoutes');
const relatorioRoutes = require('./modules/relatorios/relatoriosRoutes');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  if (!req.body) req.body = {};
  next();
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/auth', identityRoutes);
app.use('/api', tutoresAnimaisRoutes);
app.use('/api', agendamentoRoutes);
app.use('/api', atendimentoRoutes);
app.use('/api', financeiroRoutes);
app.use('/api', notificacaoRoutes);
app.use('/api', relatorioRoutes);

app.get('/', (req, res) => res.json({ status: 'VetCare API rodando!' }));

app.use((err, req, res, next) => {
  console.error('Falha não tratada na API:', err);
  if (res.headersSent) return next(err);
  res.status(500).json({ erro: 'Erro interno ao processar a requisição.' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Servidor VetCare rodando na porta ${PORT}`));