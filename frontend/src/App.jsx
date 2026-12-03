import React, { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const assets = {
  cross: '/assets/cross.svg',
  mail: '/assets/mail.svg',
  eyeOff: '/assets/eye-off.svg',
  shield: '/assets/shield.svg',
  vet: '/assets/vet.png',
};
const animalSpecies = ['Cão', 'Gato', 'Ave', 'Coelho', 'Roedor', 'Peixe', 'Réptil', 'Equino', 'Outro'];
const appointmentTimeSlots = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
];
const appointmentSlotError = 'Horário fora do expediente. Agende das 08:00 às 12:00 ou das 14:00 às 18:00, em intervalos de 30 minutos.';

async function request(path, options = {}) {
  const token = localStorage.getItem('vetcare_token');
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.erro || 'Não foi possível concluir a operação.');
  }
  return body;
}

function Brand() {
  return (
    <div className="brand reference-brand" aria-label="VetCare">
      <span className="brand-mark"><img src={assets.cross} alt="" /></span>
      <span>VetCare</span>
    </div>
  );
}

function WelcomePanel() {
  return (
    <aside className="welcome-panel">
      <div className="welcome-brand"><Brand /></div>
      <div className="welcome-copy">
        <p className="eyebrow">CUIDADO ANIMAL, EM CADA DETALHE</p>
        <h1>Mais tempo para cuidar. Mais clareza para toda a equipe.</h1>
        <p className="lead">Agenda, pacientes e histórico clínico reunidos em um só lugar.</p>
      </div>
      <figure className="welcome-visual">
        <img className="vet-photo" src={assets.vet} alt="Veterinária examinando um cachorro durante uma consulta" />
        <figcaption className="welcome-caption"><span aria-hidden="true" />Uma rotina mais leve para quem cuida.</figcaption>
      </figure>
      <p className="panel-note">VetCare <span aria-hidden="true">·</span> Gestão clínica com cuidado.</p>
    </aside>
  );
}

function Login({ onLogin }) {
  const [form, setForm] = useState({ email: '', senha: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      localStorage.setItem('vetcare_token', session.token);
      localStorage.setItem('vetcare_user', JSON.stringify(session.usuario));
      onLogin(session.usuario);
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page reference-login">
      <WelcomePanel />
      <section className="auth-panel">
        <div className="auth-content">
          <header className="auth-intro">
            <p className="eyebrow">ACESSO DA EQUIPE</p>
            <h2>Entre na sua clínica.</h2>
            <p>Entre com sua conta da clínica para continuar.</p>
          </header>
          <form onSubmit={handleSubmit} className="login-form" noValidate>
            <label className="field">
              <span>E-mail</span>
              <span className="input-wrap">
                <input type="email" name="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} autoComplete="email" placeholder="voce@clinica.com.br" required />
                <img src={assets.mail} alt="" />
              </span>
            </label>
            <label className="field">
              <span>Senha</span>
              <span className="input-wrap">
                <input type={showPassword ? 'text' : 'password'} name="senha" value={form.senha} onChange={(event) => setForm({ ...form, senha: event.target.value })} autoComplete="current-password" placeholder="Digite sua senha" required />
                <button className={`visibility-button ${showPassword ? 'is-visible' : ''}`} type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
                  <img src={assets.eyeOff} alt="" />
                </button>
              </span>
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-button" disabled={loading}>{loading ? 'Entrando…' : 'Entrar'}</button>
          </form>
          <p className="login-access-note"><img src={assets.shield} alt="" />Acesso seguro conforme o perfil da sua equipe.</p>
          <footer className="support"><p>Precisa de acesso? Fale com o administrador da clínica.</p></footer>
        </div>
      </section>
    </main>
  );
}

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('vetcare_user')) || null;
    } catch {
      return null;
    }
  });
  const [section, setSection] = useState('agenda');

  function logout() {
    localStorage.removeItem('vetcare_token');
    localStorage.removeItem('vetcare_user');
    setUser(null);
  }

  if (!user) return <Login onLogin={setUser} />;

  return (
    <Dashboard
      user={user}
      section={section}
      onSectionChange={setSection}
      onLogout={logout}
    />
  );
}

function Dashboard({ user, section, onSectionChange, onLogout }) {
  const [toast, setToast] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(''), 3500);
  }

  const content = {
    'visao-geral': <Overview user={user} refreshKey={refreshKey} onNavigate={onSectionChange} />,
    tutores: <Tutors onNotify={notify} />,
    animais: <Animals onNotify={notify} />,
    agenda: <Schedule user={user} onNotify={notify} refreshKey={refreshKey} canOpenRecord={user.perfil === 'VET'} onOpenRecord={(animal, appointment) => {
      if (user.perfil !== 'VET') {
        notify('Acesso ao prontuário disponível apenas para veterinários.');
        return;
      }
      setSelectedAnimal(animal);
      setSelectedAppointment(appointment || null);
      onSectionChange('prontuario');
    }} />,
    prontuario: user.perfil === 'VET'
      ? <Prontuario animal={selectedAnimal} appointment={selectedAppointment} user={user} onBack={() => onSectionChange('agenda')} onNotify={notify} />
      : <AccessDenied />,
    usuarios: user.perfil === 'ADMIN' ? <StaffManagement type="usuarios" onNotify={notify} /> : <AccessDenied />,
    veterinarios: user.perfil === 'ADMIN' ? <StaffManagement type="veterinarios" onNotify={notify} /> : <AccessDenied />,
    financeiro: ['ADMIN', 'RECEP'].includes(user.perfil) ? <Finance onNotify={notify} /> : <AccessDenied />,
    notificacoes: <Notifications onNotify={notify} />,
    relatorios: user.perfil === 'ADMIN' ? <Reports /> : <AccessDenied />,
  }[section];

  return (
    <div className="clinic-shell">
      <header className="clinic-header">
        <Brand />
        <nav className="clinic-nav" aria-label="Navegação principal">
          <button className={section === 'agenda' ? 'active' : ''} aria-current={section === 'agenda' ? 'page' : undefined} onClick={() => onSectionChange('agenda')}>Agenda</button>
          <button className={section === 'tutores' ? 'active' : ''} aria-current={section === 'tutores' ? 'page' : undefined} onClick={() => onSectionChange('tutores')}>Tutores</button>
          <button className={section === 'animais' ? 'active' : ''} aria-current={section === 'animais' ? 'page' : undefined} onClick={() => onSectionChange('animais')}>Animais</button>
          {user.perfil === 'VET' && <button className={section === 'prontuario' ? 'active' : ''} aria-current={section === 'prontuario' ? 'page' : undefined} onClick={() => onSectionChange('prontuario')}>Prontuário</button>}
          {user.perfil === 'ADMIN' && <button className={section === 'usuarios' ? 'active' : ''} aria-current={section === 'usuarios' ? 'page' : undefined} onClick={() => onSectionChange('usuarios')}>Usuários</button>}
          {user.perfil === 'ADMIN' && <button className={section === 'veterinarios' ? 'active' : ''} aria-current={section === 'veterinarios' ? 'page' : undefined} onClick={() => onSectionChange('veterinarios')}>Veterinários</button>}
          {['ADMIN', 'RECEP'].includes(user.perfil) && <button className={section === 'financeiro' ? 'active' : ''} aria-current={section === 'financeiro' ? 'page' : undefined} onClick={() => onSectionChange('financeiro')}>Financeiro</button>}
          <button className={section === 'notificacoes' ? 'active' : ''} aria-current={section === 'notificacoes' ? 'page' : undefined} onClick={() => onSectionChange('notificacoes')}>Lembretes</button>
          {user.perfil === 'ADMIN' && <button className={section === 'relatorios' ? 'active' : ''} aria-current={section === 'relatorios' ? 'page' : undefined} onClick={() => onSectionChange('relatorios')}>Relatórios</button>}
        </nav>
        <div className="profile">
          <span className="profile-copy"><strong>{user.nome}</strong><small>{roleLabel(user.perfil)} · Equipe VetCare</small></span>
          <span className="profile-avatar">{user.nome?.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>
          <button className="header-logout" onClick={onLogout}>Sair</button>
        </div>
      </header>
      {toast && <div className="toast" role="status">{toast}</div>}
      <main className="clinic-content"><div className="clinic-view" key={section}>{content}</div></main>
      <footer className="clinic-footer"><span>VetCare · Clínica veterinária</span><span>Demonstração · dados fictícios</span></footer>
    </div>
  );
}

function NavItem({ active, icon, label, onClick }) {
  return <button className={`nav-item ${active ? 'active' : ''}`} onClick={onClick}><span>{icon}</span>{label}</button>;
}

function Overview({ user, onNavigate, refreshKey }) {
  const [data, setData] = useState({ agenda: [], animais: [], error: '' });
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    Promise.all([request(`/api/agenda?data=${today}`), request('/api/animais')])
      .then(([agenda, animais]) => setData({ agenda, animais, error: '' }))
      .catch((error) => setData((current) => ({ ...current, error: error.message })));
  }, [today, refreshKey]);

  return (
    <>
      <div className="welcome-row">
        <div><h2>Olá, {user.nome?.split(' ')[0]}!</h2><p className="muted">Aqui está o resumo da sua clínica hoje.</p></div>
        <button className="button primary" onClick={() => onNavigate('agenda')}>+ Nova consulta</button>
      </div>
      {data.error && <p className="error-message">{data.error}</p>}
      <div className="stats-grid">
        <StatCard label="Consultas hoje" value={data.agenda.length} />
        <StatCard label="Animais cadastrados" value={data.animais.length} />
        <StatCard label="Próximo atendimento" value={formatTime(data.agenda[0]?.data_hora) || '--:--'} />
      </div>
      <section className="panel">
        <div className="panel-heading"><div><h2>Agenda de hoje</h2><p className="muted">{formatDate(today)}</p></div><button className="text-button" onClick={() => onNavigate('agenda')}>Ver agenda completa →</button></div>
        {data.agenda.length === 0 ? <EmptyState text="Nenhuma consulta agendada para hoje." /> : <AppointmentList items={data.agenda.slice(0, 5)} />}
      </section>
    </>
  );
}

function StatCard({ label, value }) {
  return <div className="stat-card"><span className="muted">{label}</span><strong>{value}</strong></div>;
}

function Tutors({ onNotify }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ nome: '', telefone: '', email: '', cpf: '' });
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  function load() { request('/api/tutores').then(setItems).catch((error) => setError(error.message)); }
  useEffect(load, []);

  async function submit(event) {
    event.preventDefault();
    try {
      await request(editingId ? `/api/tutores/${editingId}` : '/api/tutores', { method: editingId ? 'PATCH' : 'POST', body: JSON.stringify(form) });
      setForm({ nome: '', telefone: '', email: '', cpf: '' });
      setShowForm(false);
      setEditingId(null);
      onNotify(editingId ? 'Tutor atualizado com sucesso.' : 'Tutor cadastrado com sucesso.');
      load();
    } catch (submitError) { setError(submitError.message); }
  }

  return <section className="panel">
    <div className="panel-heading"><div><h2>Tutores</h2><p className="muted">Gerencie os responsáveis pelos animais.</p></div><button className="button primary" onClick={() => { setEditingId(null); setForm({ nome: '', telefone: '', email: '', cpf: '' }); setShowForm(!showForm); }}>+ Novo tutor</button></div>
    {showForm && <EntityForm title={editingId ? 'Editar tutor' : 'Cadastrar tutor'} fields={['nome', 'telefone', 'email', 'cpf']} values={form} onChange={setForm} onSubmit={submit} onCancel={() => { setShowForm(false); setEditingId(null); }} />}
    {error && <p className="error-message">{error}</p>}
    <div className="table-wrap"><table><thead><tr><th>Nome</th><th>Telefone</th><th>E-mail</th><th>CPF</th><th>Ações</th></tr></thead><tbody>
      {items.map((item) => <tr key={item.id}><td><strong>{item.nome}</strong></td><td>{item.telefone || '—'}</td><td>{item.email || '—'}</td><td>{item.cpf || '—'}</td><td><button className="text-button" onClick={() => { setForm({ nome: item.nome || '', telefone: item.telefone || '', email: item.email || '', cpf: item.cpf || '' }); setEditingId(item.id); setShowForm(true); }}>Editar</button><button className="text-button danger-text" onClick={async () => { if (!window.confirm(`Excluir o tutor ${item.nome}?`)) return; try { await request(`/api/tutores/${item.id}`, { method: 'DELETE' }); load(); onNotify('Tutor excluído.'); } catch (deleteError) { setError(deleteError.message); } }}>Excluir</button></td></tr>)}
    </tbody></table>{items.length === 0 && <EmptyState text="Nenhum tutor cadastrado." />}</div>
  </section>;
}

function Animals({ onNotify }) {
  const [items, setItems] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [form, setForm] = useState({ nome: '', especie: '', raca: '', idade: '', peso: '', tutor_id: '' });
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  function load() { request('/api/animais').then(setItems).catch((error) => setError(error.message)); }
  useEffect(() => { load(); request('/api/tutores').then(setTutors).catch(() => {}); }, []);

  async function submit(event) {
    event.preventDefault();
    try {
      await request(editingId ? `/api/animais/${editingId}` : '/api/animais', { method: editingId ? 'PATCH' : 'POST', body: JSON.stringify({ ...form, idade: Number(form.idade), peso: Number(form.peso), tutor_id: form.tutor_id }) });
      setForm({ nome: '', especie: '', raca: '', idade: '', peso: '', tutor_id: '' });
      setShowForm(false);
      setEditingId(null);
      onNotify(editingId ? 'Animal atualizado com sucesso.' : 'Animal cadastrado com sucesso.');
      load();
    } catch (submitError) { setError(submitError.message); }
  }

  return <section className="panel">
    <div className="panel-heading"><div><h2>Animais</h2><p className="muted">Acompanhe os pacientes cadastrados.</p></div><button className="button primary" onClick={() => { setEditingId(null); setForm({ nome: '', especie: '', raca: '', idade: '', peso: '', tutor_id: '' }); setShowForm(!showForm); }}>+ Novo animal</button></div>
    {showForm && <form className="entity-form" onSubmit={submit}><h3>{editingId ? 'Editar animal' : 'Cadastrar animal'}</h3><div className="form-grid">
      {['nome', 'especie', 'raca', 'idade', 'peso'].map((field) => <label key={field}>{fieldLabel(field)}
        {field === 'especie'
          ? <select value={form.especie} onChange={(event) => setForm({ ...form, especie: event.target.value })} required>
            <option value="">Selecione a espécie</option>
            {form.especie && !animalSpecies.includes(form.especie) && <option value={form.especie}>{form.especie}</option>}
            {animalSpecies.map((species) => <option key={species} value={species}>{species}</option>)}
          </select>
          : <input type={['idade', 'peso'].includes(field) ? 'number' : 'text'} min="0" step={field === 'peso' ? '0.1' : '1'} value={form[field]} onChange={(event) => setForm({ ...form, [field]: event.target.value })} required={field === 'nome'} />}
      </label>)}
      <label>Tutor<select value={form.tutor_id} onChange={(event) => setForm({ ...form, tutor_id: event.target.value })} required><option value="">Selecione</option>{tutors.map((tutor) => <option key={tutor.id} value={tutor.id}>{tutor.nome}</option>)}</select></label>
    </div><FormActions onCancel={() => { setShowForm(false); setEditingId(null); }} /></form>}
    {error && <p className="error-message">{error}</p>}
    <div className="table-wrap"><table><thead><tr><th>Animal</th><th>Espécie</th><th>Raça</th><th>Tutor</th><th>Peso</th><th>Ações</th></tr></thead><tbody>
      {items.map((item) => <tr key={item.id}><td><strong>{item.nome}</strong></td><td>{item.especie || '—'}</td><td>{item.raca || '—'}</td><td>{item.tutores?.nome || '—'}</td><td>{item.peso ? `${item.peso} kg` : '—'}</td><td><button className="text-button" onClick={() => { setForm({ nome: item.nome || '', especie: item.especie || '', raca: item.raca || '', idade: item.idade || '', peso: item.peso || '', tutor_id: item.tutor_id || '' }); setEditingId(item.id); setShowForm(true); }}>Editar</button><button className="text-button danger-text" onClick={async () => { if (!window.confirm(`Excluir o animal ${item.nome}?`)) return; try { await request(`/api/animais/${item.id}`, { method: 'DELETE' }); load(); onNotify('Animal excluído.'); } catch (deleteError) { setError(deleteError.message); } }}>Excluir</button></td></tr>)}
    </tbody></table>{items.length === 0 && <EmptyState text="Nenhum animal cadastrado." />}</div>
  </section>;
}

function Schedule({ user, onNotify, refreshKey, canOpenRecord, onOpenRecord }) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [view, setView] = useState('day');
  const [veterinarianId, setVeterinarianId] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [animals, setAnimals] = useState([]);
  const [vets, setVets] = useState([]);
  const [editingAppointmentId, setEditingAppointmentId] = useState(null);
  const [form, setForm] = useState({ animal_id: '', veterinario_id: '', data_hora: '', tipo: 'Consulta' });
  const [error, setError] = useState('');
  const availableSlot = view === 'day' ? findAvailableSlot(appointments) : '';
  const scheduleRows = getScheduleRows(appointments, availableSlot);
  const activeAppointments = appointments.filter((appointment) => appointment.status !== 'CANCELADA');
  const selectedVeterinarian = vets.find((vet) => String(vet.id) === String(veterinarianId));

  function load() {
    const params = new URLSearchParams({ [view === 'day' ? 'dia' : 'semana']: date });
    if (veterinarianId) params.set('veterinario', veterinarianId);
    request(`/api/agenda?${params}`).then(setAppointments).catch((error) => setError(error.message));
  }
  useEffect(() => { load(); }, [date, view, veterinarianId, refreshKey]);
  useEffect(() => { Promise.all([request('/api/animais'), request('/auth/veterinarios')]).then(([animalsData, vetsData]) => { setAnimals(animalsData); setVets(vetsData); }).catch((error) => setError(error.message)); }, []);

  async function submit(event) {
    event.preventDefault();
    const appointmentTime = form.data_hora.split('T')[1]?.slice(0, 5);
    if (!appointmentTimeSlots.includes(appointmentTime)) {
      setError(appointmentSlotError);
      return;
    }
    try {
      const appointmentDate = form.data_hora.split('T')[0];
      await request(editingAppointmentId ? `/api/consultas/${editingAppointmentId}` : '/api/consultas', {
        method: editingAppointmentId ? 'PATCH' : 'POST',
        body: JSON.stringify(form),
      });
      if (appointmentDate) setDate(appointmentDate);
      setEditingAppointmentId(null);
      setForm({ animal_id: '', veterinario_id: '', data_hora: '', tipo: 'Consulta' });
      onNotify(editingAppointmentId ? 'Consulta reagendada com sucesso.' : 'Consulta agendada com sucesso.');
      load();
    } catch (submitError) { setError(submitError.message); }
  }

  async function cancel(id) {
    if (!window.confirm('Deseja cancelar esta consulta?')) return;
    try { await request(`/api/consultas/${id}/cancelar`, { method: 'PATCH' }); onNotify('Consulta cancelada.'); load(); } catch (cancelError) { setError(cancelError.message); }
  }

  function reschedule(item) {
    setEditingAppointmentId(item.id);
    setForm({
      animal_id: item.animal_id,
      veterinario_id: item.veterinario_id,
      data_hora: item.data_hora.slice(0, 16),
      tipo: item.tipo || 'Consulta',
    });
  }

  return <section className="schedule-page">
    <div className="schedule-heading">
      <div><p className="eyebrow">AGENDA DA CLÍNICA</p><h1>Agenda {view === 'day' ? 'de consultas' : 'semanal'}</h1><p>Organize os atendimentos por data e profissional.</p></div>
      <span className="role-pill">Perfil da equipe · {roleLabel(user?.perfil)}</span>
    </div>
    <div className="agenda-toolbar">
      <button className="today-button" onClick={() => setDate(new Date().toISOString().slice(0, 10))}>Hoje</button>
      <button className="date-arrow" onClick={() => shiftDate(date, -1, setDate)}>‹</button>
      <strong>{formatLongDate(date)}</strong>
      <button className="date-arrow" onClick={() => shiftDate(date, 1, setDate)}>›</button>
      <div className="view-toggle"><button className={view === 'day' ? 'selected' : ''} onClick={() => setView('day')}>Dia</button><button className={view === 'week' ? 'selected' : ''} onClick={() => setView('week')}>Semana</button></div>
      <span className="toolbar-spacer" />
      <span className="professional-label">Profissional</span>
      <select className="toolbar-vet" aria-label="Filtrar por profissional" value={veterinarianId} onChange={(event) => setVeterinarianId(event.target.value)}><option value="">Todos</option>{vets.map((vet) => <option key={vet.id} value={vet.id}>{vet.nome}</option>)}</select>
    </div>
    {error && <p className="error-message">{error}</p>}
    <div className="schedule-grid">
      <section className="day-card">
        <div className="day-card-heading"><div><h2>{view === 'day' ? 'Atendimentos do dia' : 'Atendimentos da semana'}</h2><p>{selectedVeterinarian?.nome || 'Todos os profissionais'}</p></div><span>{activeAppointments.length} {activeAppointments.length === 1 ? 'consulta' : 'consultas'} {view === 'day' ? (availableSlot ? `· próximo horário livre às ${availableSlot}` : '· sem horários livres') : 'nesta semana'}</span></div>
        <div className="day-appointments">
          {appointments.length === 0 && !availableSlot && <EmptyState text="Nenhuma consulta para esta data." />}
          {scheduleRows.map((row) => row.type === 'free'
            ? <div className="free-slot" key={`free-${row.time}`}><time>{row.time}</time><div><strong>Horário disponível</strong><small>{selectedVeterinarian?.nome || 'Sem consultas registradas nesse horário'} · duração de 30 minutos</small></div><span>Disponível</span></div>
            : <ScheduleRow key={row.item.id} item={row.item} showDate={view === 'week'} canOpenRecord={canOpenRecord} onOpenRecord={onOpenRecord} onCancel={cancel} onReschedule={reschedule} />)}
        </div>
      </section>
      <aside className="booking-card">
        <div className="booking-heading"><h2>{editingAppointmentId ? 'Reagendar consulta' : 'Novo agendamento'}</h2><p>Agende ou retorne de um paciente.</p></div>
        <form onSubmit={submit} className="booking-form">
          <label>Animal *<select value={form.animal_id} onChange={(event) => setForm({ ...form, animal_id: event.target.value })} required><option value="">Selecione um animal</option>{animals.map((animal) => <option key={animal.id} value={animal.id}>{animal.nome} · {animal.especie}</option>)}</select></label>
          <label>Tutor vinculado *<input value={animals.find((animal) => String(animal.id) === String(form.animal_id))?.tutores?.nome || ''} placeholder="Selecione o animal" readOnly /></label>
          <small className="form-hint">O tutor é carregado do cadastro do animal.</small>
          <label>Veterinário *<select value={form.veterinario_id} onChange={(event) => setForm({ ...form, veterinario_id: event.target.value })} required><option value="">Selecione</option>{vets.map((vet) => <option key={vet.id} value={vet.id}>{vet.nome}</option>)}</select></label>
          <div className="booking-two-columns"><label>Data *<input type="date" value={form.data_hora.split('T')[0] || date} onChange={(event) => setForm({ ...form, data_hora: `${event.target.value}T${form.data_hora.split('T')[1]?.slice(0, 5) || ''}` })} required /></label><label>Hora *<select value={form.data_hora.split('T')[1]?.slice(0, 5) || ''} onChange={(event) => setForm({ ...form, data_hora: `${form.data_hora.split('T')[0] || date}T${event.target.value}` })} required><option value="">Selecione</option>{form.data_hora.split('T')[1] && !appointmentTimeSlots.includes(form.data_hora.split('T')[1].slice(0, 5)) && <option value={form.data_hora.split('T')[1].slice(0, 5)} disabled>{form.data_hora.split('T')[1].slice(0, 5)} · horário não permitido</option>}{appointmentTimeSlots.map((time) => <option value={time} key={time}>{time}</option>)}</select></label></div>
          <small className="form-hint">Atendimentos de 30 min: 08:00–12:00 e 14:00–18:00.</small>
          <label>Tipo e duração<select value={form.tipo} onChange={(event) => setForm({ ...form, tipo: event.target.value })}><option value="Retorno">Retorno · 30 minutos</option><option value="Consulta">Consulta · 30 minutos</option><option value="Vacinação">Vacinação · 30 minutos</option></select></label>
          <div className="booking-summary">◷ &nbsp; {form.data_hora ? `${formatShortDate(form.data_hora)} · horário selecionado` : 'Selecione data e horário'}<small>O conflito de horário será verificado ao confirmar.</small></div>
          <label className="check-label"><input type="checkbox" defaultChecked /> Enviar lembrete de consulta ao tutor</label>
          <button className="primary-button compact-button">Confirmar agendamento</button>
        </form>
      </aside>
    </div>
    <p className="privacy-note">O prontuário clínico é restrito a veterinários. A recepção não acessa dados clínicos.</p>
  </section>;
}

function ScheduleRow({ item, showDate, canOpenRecord, onOpenRecord, onCancel, onReschedule }) {
  const status = item.status === 'CANCELADA' ? 'Cancelada' : item.status === 'CONFIRMADA' ? 'Confirmada' : 'Em atendimento';
  return <article className={`schedule-row ${item.status === 'CANCELADA' ? 'row-cancelled' : ''}`}>
    <time>{formatTime(item.data_hora)}</time>
    <div className="schedule-row-main"><strong>{item.animais?.nome || 'Animal não informado'} · {item.animais?.especie || 'Paciente'}</strong><small>{showDate && `${formatShortDate(item.data_hora)} · `}{item.animais?.tutores?.nome || 'Tutor não informado'} · {item.tipo || 'Consulta'} · 30 min</small>
      {item.status !== 'CANCELADA' && <div className="row-actions">{canOpenRecord && <button onClick={() => onOpenRecord(item.animais, item)}>Abrir prontuário →</button>}<button onClick={() => onReschedule(item)}>Reagendar</button><button onClick={() => onCancel(item.id)}>Cancelar consulta</button><small>Consulta #{String(item.id).slice(0, 8)}</small></div>}
    </div>
    <span className={`schedule-status ${item.status === 'CANCELADA' ? 'status-cancelled' : ''}`}>{status}</span>
  </article>;
}

function AppointmentList({ items, onCancel }) {
  return <div className="appointment-list">{items.map((item) => <article className={`appointment ${item.status === 'CANCELADA' ? 'cancelled' : ''}`} key={item.id}>
    <div className="appointment-time"><strong>{formatTime(item.data_hora)}</strong><span>{item.tipo}</span></div>
    <div className="appointment-main"><strong>{item.animais?.nome || 'Animal não informado'}</strong><span>{item.animais?.tutores?.nome || 'Tutor não informado'} · Dr(a). {item.usuarios?.nome || 'Não informado'}</span></div>
    <span className={`badge ${item.status === 'CANCELADA' ? 'badge-red' : 'badge-green'}`}>{item.status}</span>
    {onCancel && item.status !== 'CANCELADA' && <button className="icon-button" title="Cancelar consulta" onClick={() => onCancel(item.id)}>×</button>}
  </article>)}</div>;
}

function AccessDenied() {
  return <section className="panel"><h2>Acesso não autorizado</h2><p>Seu perfil não tem permissão para acessar esta área.</p></section>;
}

function StaffManagement({ type, onNotify }) {
  const isUser = type === 'usuarios';
  const endpoint = isUser ? '/auth/usuarios' : '/auth/veterinarios';
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ nome: '', email: '', senha: '', perfil: 'RECEP', crmv: '', especialidade: '' });
  const [availabilityVet, setAvailabilityVet] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [availabilityForm, setAvailabilityForm] = useState({ dia_semana: '1', inicio: '09:00', fim: '17:00' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try { setItems(await request(endpoint)); setError(''); }
    catch (loadError) { setError(loadError.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [endpoint]);

  function startEdit(item) {
    setEditing(item.id);
    setForm({ nome: item.nome || '', email: item.email || '', senha: '', perfil: item.perfil || 'VET', crmv: item.crmv || '', especialidade: item.especialidade || '' });
  }

  async function submit(event) {
    event.preventDefault();
    const body = { ...form };
    if (editing && !body.senha) delete body.senha;
    if (!isUser) delete body.perfil;
    try {
      await request(editing ? `${endpoint}/${editing}` : endpoint, { method: editing ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      setEditing(null);
      setForm({ nome: '', email: '', senha: '', perfil: 'RECEP', crmv: '', especialidade: '' });
      await load();
      onNotify(editing ? 'Cadastro atualizado.' : 'Cadastro criado.');
    } catch (saveError) { setError(saveError.message); }
  }

  async function remove(item) {
    if (!window.confirm(`Excluir o cadastro de ${item.nome}?`)) return;
    try { await request(`${endpoint}/${item.id}`, { method: 'DELETE' }); await load(); onNotify('Cadastro excluído.'); }
    catch (removeError) { setError(removeError.message); }
  }

  async function loadAvailability(vet) {
    setAvailabilityVet(vet);
    try { setAvailability(await request(`${endpoint}/${vet.id}/disponibilidades`)); setError(''); }
    catch (loadError) { setError(loadError.message); }
  }

  async function addAvailability(event) {
    event.preventDefault();
    try {
      await request(`${endpoint}/${availabilityVet.id}/disponibilidades`, { method: 'POST', body: JSON.stringify(availabilityForm) });
      await loadAvailability(availabilityVet);
      onNotify('Disponibilidade adicionada.');
    } catch (saveError) { setError(saveError.message); }
  }

  return <section className="panel">
    <div className="panel-heading"><div><h2>{isUser ? 'Usuários e perfis' : 'Veterinários'}</h2><p className="muted">{isUser ? 'Gerencie o acesso da equipe.' : 'Gerencie os profissionais da clínica.'}</p></div></div>
    <form className="entity-form" onSubmit={submit}><h3>{editing ? 'Editar cadastro' : 'Novo cadastro'}</h3>
      <div className="form-grid">
        <label>Nome<input value={form.nome} onChange={(event) => setForm({ ...form, nome: event.target.value })} required /></label>
        <label>E-mail<input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
        <label>{editing ? 'Nova senha (opcional)' : 'Senha (mínimo 8 caracteres)'}<input type="password" value={form.senha} onChange={(event) => setForm({ ...form, senha: event.target.value })} minLength="8" required={!editing} /></label>
        {isUser && <label>Perfil<select value={form.perfil} onChange={(event) => setForm({ ...form, perfil: event.target.value })}><option value="ADMIN">Administrador</option><option value="RECEP">Recepcionista</option><option value="VET">Veterinário</option></select></label>}
        {(!isUser || form.perfil === 'VET') && <><label>CRMV<input value={form.crmv} onChange={(event) => setForm({ ...form, crmv: event.target.value })} required={!isUser || form.perfil === 'VET'} /></label><label>Especialidade<input value={form.especialidade} onChange={(event) => setForm({ ...form, especialidade: event.target.value })} required={!isUser} /></label></>}
      </div>
      {error && <p className="error-message">{error}</p>}
      <div className="form-actions"><button type="button" className="button secondary" onClick={() => { setEditing(null); setForm({ nome: '', email: '', senha: '', perfil: 'RECEP', crmv: '', especialidade: '' }); }}>Limpar</button><button className="button primary">{editing ? 'Salvar alterações' : 'Cadastrar'}</button></div>
    </form>
    {loading ? <p>Carregando…</p> : <div className="table-wrap"><table><thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>CRMV</th>{!isUser && <th>Especialidade</th>}<th>Ações</th></tr></thead><tbody>
      {items.map((item) => <tr key={item.id}><td><strong>{item.nome}</strong></td><td>{item.email}</td><td>{roleLabel(item.perfil)}</td><td>{item.crmv || '—'}</td>{!isUser && <td>{item.especialidade || '—'}</td>}<td>{!isUser && <button className="text-button" onClick={() => loadAvailability(item)}>Horários</button>}<button className="text-button" onClick={() => startEdit(item)}>Editar</button><button className="text-button danger-text" onClick={() => remove(item)}>Excluir</button></td></tr>)}
    </tbody></table>{!items.length && <EmptyState text="Nenhum cadastro encontrado." />}</div>}
    {availabilityVet && <section className="entity-form"><div className="panel-heading"><h3>Disponibilidade · {availabilityVet.nome}</h3><button className="text-button" onClick={() => setAvailabilityVet(null)}>Fechar</button></div>
      <form className="form-grid" onSubmit={addAvailability}><label>Dia da semana<select value={availabilityForm.dia_semana} onChange={(event) => setAvailabilityForm({ ...availabilityForm, dia_semana: event.target.value })}>{['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'].map((day, index) => <option value={index} key={day}>{day}</option>)}</select></label><label>Início<input type="time" value={availabilityForm.inicio} onChange={(event) => setAvailabilityForm({ ...availabilityForm, inicio: event.target.value })} required /></label><label>Fim<input type="time" value={availabilityForm.fim} onChange={(event) => setAvailabilityForm({ ...availabilityForm, fim: event.target.value })} required /></label><button className="button primary">Adicionar horário</button></form>
      {!availability.length ? <EmptyState text="Nenhum horário cadastrado." /> : <div className="appointment-list">{availability.map((item) => <article className="appointment" key={item.id}><div className="appointment-main"><strong>{['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'][item.dia_semana]}</strong><span>{item.inicio} às {item.fim}</span></div><button className="text-button danger-text" onClick={async () => { try { await request(`${endpoint}/${availabilityVet.id}/disponibilidades/${item.id}`, { method: 'DELETE' }); await loadAvailability(availabilityVet); } catch (removeError) { setError(removeError.message); } }}>Remover</button></article>)}</div>}
    </section>}
  </section>;
}

function Finance({ onNotify }) {
  const [summary, setSummary] = useState(null);
  const [payments, setPayments] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ tutor_id: '', consulta_id: '', valor: '', metodo: 'PIX', descricao: '' });

  async function load() {
    try {
      const [dashboard, paymentData] = await Promise.all([request('/api/financeiro/dashboard'), request('/api/pagamentos')]);
      setSummary(dashboard);
      setPayments(paymentData);
      setError('');
    } catch (loadError) { setError(loadError.message); }
  }
  useEffect(() => {
    load();
    Promise.all([request('/api/tutores'), request('/api/agenda')])
      .then(([tutorData, appointmentData]) => { setTutors(tutorData); setAppointments(appointmentData); })
      .catch((loadError) => setError(loadError.message));
  }, []);

  async function submit(event) {
    event.preventDefault();
    try {
      await request('/api/pagamentos', { method: 'POST', body: JSON.stringify({ ...form, valor: Number(form.valor), tutor_id: form.tutor_id || null, consulta_id: form.consulta_id || null }) });
      setForm({ tutor_id: '', consulta_id: '', valor: '', metodo: 'PIX', descricao: '' });
      await load();
      onNotify('Pagamento registrado.');
    } catch (saveError) { setError(saveError.message); }
  }

  return <section className="panel"><div className="panel-heading"><div><h2>Financeiro</h2><p className="muted">Pagamentos e resumo do período.</p></div></div>
    {error && <p className="error-message">{error}</p>}
    <div className="stats-grid"><StatCard label="Total recebido" value={currency(summary?.total_recebido)} icon="$" /><StatCard label="Total pendente" value={currency(summary?.total_pendente)} icon="◷" /><StatCard label="Pagamentos" value={summary?.quantidade_pagamentos || 0} icon="▤" /></div>
    <form className="entity-form" onSubmit={submit}><h3>Registrar pagamento</h3><div className="form-grid">
      <label>Tutor<select value={form.tutor_id} onChange={(event) => setForm({ ...form, tutor_id: event.target.value })}><option value="">Selecione</option>{tutors.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>
      <label>Consulta (opcional)<select value={form.consulta_id} onChange={(event) => setForm({ ...form, consulta_id: event.target.value })}><option value="">Sem vínculo</option>{appointments.map((item) => <option key={item.id} value={item.id}>#{item.id} · {formatDate(item.data_hora.slice(0, 10))} · {item.animais?.nome}</option>)}</select></label>
      <label>Valor<input type="number" min="0.01" step="0.01" value={form.valor} onChange={(event) => setForm({ ...form, valor: event.target.value })} required /></label>
      <label>Forma de pagamento<select value={form.metodo} onChange={(event) => setForm({ ...form, metodo: event.target.value })}>{['PIX', 'DINHEIRO', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'TRANSFERENCIA'].map((method) => <option key={method} value={method}>{method.replaceAll('_', ' ')}</option>)}</select></label>
      <label>Descrição<input value={form.descricao} onChange={(event) => setForm({ ...form, descricao: event.target.value })} /></label>
    </div><button className="button primary">Salvar pagamento</button></form>
    <div className="table-wrap"><table><thead><tr><th>Data</th><th>Tutor</th><th>Descrição</th><th>Forma</th><th>Status</th><th>Valor</th></tr></thead><tbody>{payments.map((item) => <tr key={item.id}><td>{formatShortDate(item.created_at)}</td><td>{item.tutores?.nome || '—'}</td><td>{item.descricao || `Consulta ${item.consulta_id || ''}`}</td><td>{item.metodo}</td><td>{item.status}</td><td>{currency(item.valor)}</td></tr>)}</tbody></table>{!payments.length && <EmptyState text="Nenhum pagamento registrado neste período." />}</div>
  </section>;
}

function Notifications({ onNotify }) {
  const [items, setItems] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ tutor_id: '', tipo: 'CONSULTA', mensagem: '', agendada_para: '' });
  async function load() {
    try { setItems(await request('/api/notificacoes')); setError(''); }
    catch (loadError) { setError(loadError.message); }
  }
  useEffect(() => { load(); request('/api/tutores').then(setTutors).catch((loadError) => setError(loadError.message)); }, []);
  async function submit(event) {
    event.preventDefault();
    try {
      await request('/api/notificacoes', { method: 'POST', body: JSON.stringify({ ...form, agendada_para: new Date(form.agendada_para).toISOString() }) });
      setForm({ tutor_id: '', tipo: 'CONSULTA', mensagem: '', agendada_para: '' });
      await load();
      onNotify('Lembrete adicionado à fila de envio.');
    } catch (saveError) { setError(saveError.message); }
  }
  return <section className="panel"><div className="panel-heading"><div><h2>Lembretes</h2><p className="muted">Organize lembretes de consultas e vacinas.</p></div></div>
    {error && <p className="error-message">{error}</p>}
    <p className="booking-summary">Os lembretes são registrados na fila. O envio por e-mail ou SMS depende da configuração de um provedor.</p>
    <form className="entity-form" onSubmit={submit}><h3>Novo lembrete</h3><div className="form-grid">
      <label>Tutor<select value={form.tutor_id} onChange={(event) => setForm({ ...form, tutor_id: event.target.value })} required><option value="">Selecione</option>{tutors.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>
      <label>Tipo<select value={form.tipo} onChange={(event) => setForm({ ...form, tipo: event.target.value })}><option value="CONSULTA">Consulta</option><option value="VACINA">Vacina</option></select></label>
      <label>Data e hora<input type="datetime-local" value={form.agendada_para} onChange={(event) => setForm({ ...form, agendada_para: event.target.value })} required /></label>
      <label>Mensagem<textarea value={form.mensagem} onChange={(event) => setForm({ ...form, mensagem: event.target.value })} rows="3" required /></label>
    </div><button className="button primary">Adicionar à fila</button></form>
    <div className="appointment-list">{items.map((item) => <article className="appointment" key={item.id}><div className="appointment-time"><strong>{formatShortDate(item.agendada_para)}</strong><span>{formatTime(item.agendada_para)}</span></div><div className="appointment-main"><strong>{item.tipo} · {item.tutores?.nome}</strong><span>{item.mensagem}</span></div><span className="badge badge-green">{item.status}</span></article>)}</div>
    {!items.length && <EmptyState text="Nenhum lembrete na fila." />}
  </section>;
}

function Reports() {
  const [type, setType] = useState('consultas');
  const [start, setStart] = useState(new Date(new Date().getFullYear(), 0, 1).toISOString().slice(0, 10));
  const [end, setEnd] = useState(new Date().toISOString().slice(0, 10));
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function load(event) {
    if (event) event.preventDefault();
    if (start > end) {
      setReport(null);
      setError('A data inicial deve ser anterior ou igual à data final.');
      return;
    }

    setLoading(true);
    setError('');
    setReport(null);
    try {
      const params = new URLSearchParams({ inicio: start, fim: end });
      setReport(await request(`/api/relatorios/${type}?${params}`));
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [type]);

  const isAnimalReport = type === 'animais';
  return <section className="reports-page">
    <header className="reports-heading">
      <div>
        <p className="eyebrow">INDICADORES DA CLÍNICA</p>
        <h1>Relatórios gerenciais</h1>
        <p>Escolha um relatório e período para acompanhar a operação da clínica.</p>
      </div>
      <div className="report-period">
        <span>PERÍODO</span>
        <strong>{isAnimalReport ? 'Cadastro atual' : `${formatReportInputDate(start)} — ${formatReportInputDate(end)}`}</strong>
      </div>
    </header>
    <form className="report-filters" onSubmit={load}>
      <label>Relatório
        <select value={type} onChange={(event) => setType(event.target.value)}>
          <option value="consultas">Consultas</option>
          <option value="atendimentos">Atendimentos</option>
          <option value="animais">Animais cadastrados</option>
          <option value="financeiro">Financeiro</option>
        </select>
      </label>
      <label>Início
        <input type="date" value={start} onChange={(event) => { setStart(event.target.value); setReport(null); }} disabled={isAnimalReport} required />
      </label>
      <label>Fim
        <input type="date" value={end} onChange={(event) => { setEnd(event.target.value); setReport(null); }} disabled={isAnimalReport} required />
      </label>
      <button className="button primary report-submit" disabled={loading}>{loading ? 'Gerando…' : 'Gerar relatório'}</button>
      {isAnimalReport && <p className="report-scope-note">Este relatório mostra o cadastro atual de animais; o período não se aplica.</p>}
    </form>
    {error && <p className="error-message" role="alert">{error}</p>}
    {loading && <p className="report-loading" role="status">Carregando os dados do relatório…</p>}
    {report && !loading && <ReportResults type={type} report={report} start={start} end={end} />}
  </section>;
}

function ReportResults({ type, report, start, end }) {
  const items = Array.isArray(report.itens) ? report.itens : [];
  const count = Number(report.quantidade ?? report.total ?? items.length);
  const columns = getReportColumns(type);
  const statusCounts = getReportStatusCounts(type, report, items);
  const metrics = type === 'financeiro'
    ? [
      { label: 'Pagamentos registrados', value: count },
      { label: 'Total recebido', value: formatReportCurrency(report.recebido) },
      { label: 'Total pendente', value: formatReportCurrency(report.pendente) },
    ]
    : type === 'animais'
      ? [
        { label: 'Animais cadastrados', value: count },
        { label: 'Espécies registradas', value: new Set(items.map((item) => item.especie).filter(Boolean)).size },
      ]
      : type === 'consultas'
        ? [
          { label: 'Consultas no período', value: count },
          { label: 'Consultas confirmadas', value: Number(statusCounts.CONFIRMADA || 0) },
        ]
        : [
          { label: 'Atendimentos no período', value: count },
          { label: 'Atendimentos concluídos', value: items.filter((item) => String(item.status || '').toUpperCase().includes('CONCLU')).length },
        ];

  return <div className="report-results" aria-live="polite">
    <div className="report-result-heading">
      <div>
        <span className="report-kicker">RESULTADO DO RELATÓRIO</span>
        <h2>{getReportName(type)}</h2>
        <p>{type === 'animais' ? 'Visão atual do cadastro de animais.' : `${formatReportInputDate(start)} a ${formatReportInputDate(end)}`}</p>
      </div>
      <span className="report-result-count">{count} {count === 1 ? 'registro' : 'registros'}</span>
    </div>

    <div className={`report-metrics ${metrics.length === 2 ? 'two-metrics' : ''}`}>
      {metrics.map((metric) => <article className="report-metric" key={metric.label}>
        <span>{metric.label}</span>
        <strong>{metric.value}</strong>
      </article>)}
    </div>

    {Object.keys(statusCounts).length > 0 && <section className="report-status-panel" aria-label="Distribuição por status">
      <div className="report-section-heading">
        <div><h3>Distribuição por status</h3><p>Quantidade de registros em cada situação.</p></div>
      </div>
      <div className="report-status-list">
        {Object.entries(statusCounts).sort((left, right) => Number(right[1]) - Number(left[1])).map(([status, value]) => {
          const percentage = Math.round((value / Math.max(...Object.values(statusCounts), 1)) * 100);
          return <div className="report-status-row" key={status}>
            <div className="report-status-label"><span>{formatReportStatus(status)}</span><strong>{value}</strong></div>
            <div className="report-status-track"><span className={`report-status-fill ${getReportStatusClass(status)}`} style={{ width: `${percentage}%` }} /></div>
          </div>;
        })}
      </div>
    </section>}

    <section className="report-table-section">
      <div className="report-section-heading">
        <div><h3>Detalhamento</h3><p>Registros incluídos neste relatório.</p></div>
      </div>
      {items.length === 0
        ? <div className="report-empty"><strong>Nenhum registro encontrado</strong><p>{type === 'animais' ? 'Ainda não há animais cadastrados na clínica.' : 'Tente selecionar outro período para consultar os dados da clínica.'}</p></div>
        : <div className="report-table-wrap">
          <table className="report-table">
            <thead><tr>{columns.map((column) => <th key={column.label}>{column.label}</th>)}</tr></thead>
            <tbody>{items.map((item, index) => <tr key={item.id ?? index}>
              {columns.map((column) => <td key={column.label}>{column.render(item)}</td>)}
            </tr>)}</tbody>
          </table>
        </div>}
    </section>
  </div>;
}

function getReportColumns(type) {
  const id = (value) => value ? `#${String(value).slice(0, 8)}` : '—';
  const status = (value) => <span className={`report-badge ${getReportStatusClass(value)}`}>{formatReportStatus(value)}</span>;
  if (type === 'animais') return [
    { label: 'Animal', render: (item) => item.nome || 'Sem nome' },
    { label: 'Espécie', render: (item) => item.especie || '—' },
    { label: 'Raça', render: (item) => item.raca || '—' },
    { label: 'Tutor', render: (item) => item.tutores?.nome || '—' },
  ];
  if (type === 'financeiro') return [
    { label: 'Data', render: (item) => formatReportTimestamp(item.created_at || item.pago_em) },
    { label: 'Vínculo', render: (item) => item.consulta_id ? `Consulta ${id(item.consulta_id)}` : item.tutores?.nome || (item.tutor_id ? `Tutor ${id(item.tutor_id)}` : item.descricao || 'Pagamento avulso') },
    { label: 'Método', render: (item) => formatPaymentMethod(item.metodo) },
    { label: 'Status', render: (item) => status(item.status) },
    { label: 'Valor', render: (item) => formatReportCurrency(item.valor) },
  ];
  if (type === 'atendimentos') return [
    { label: 'Atendimento', render: (item) => id(item.id) },
    { label: 'Registrado em', render: (item) => formatReportTimestamp(item.created_at) },
    { label: 'Consulta', render: (item) => id(item.consulta_id) },
    { label: 'Animal', render: (item) => id(item.animal_id) },
    { label: 'Status', render: (item) => status(item.status) },
  ];
  return [
    { label: 'Consulta', render: (item) => id(item.id) },
    { label: 'Data e horário', render: (item) => formatReportTimestamp(item.data_hora) },
    { label: 'Tipo', render: (item) => item.tipo || 'Consulta' },
    { label: 'Status', render: (item) => status(item.status) },
  ];
}

function getReportStatusCounts(type, report, items) {
  if (type === 'animais') return {};
  if (report.por_status && typeof report.por_status === 'object') return report.por_status;
  return items.reduce((counts, item) => {
    if (item.status) counts[item.status] = (counts[item.status] || 0) + 1;
    return counts;
  }, {});
}

function getReportName(type) {
  return ({ consultas: 'Consultas', atendimentos: 'Atendimentos', animais: 'Animais cadastrados', financeiro: 'Financeiro' })[type] || 'Relatório';
}

function getReportStatusClass(status) {
  const normalized = String(status || '').toUpperCase();
  if (normalized.includes('CANCEL')) return 'status-muted';
  if (normalized.includes('PEND')) return 'status-pending';
  if (normalized.includes('PAGO') || normalized.includes('CONCLU') || normalized.includes('CONFIRM')) return 'status-positive';
  return 'status-neutral';
}

function formatReportStatus(status) {
  const labels = {
    CONFIRMADA: 'Confirmada',
    CANCELADA: 'Cancelada',
    PENDENTE: 'Pendente',
    PAGO: 'Pago',
    CONCLUIDO: 'Concluído',
    CONCLUÍDO: 'Concluído',
    EM_ATENDIMENTO: 'Em atendimento',
    SEM_STATUS: 'Sem status',
  };
  const value = String(status || 'SEM_STATUS').toUpperCase();
  return labels[value] || value.toLowerCase().replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase());
}

function formatPaymentMethod(method) {
  const labels = {
    DINHEIRO: 'Dinheiro',
    PIX: 'Pix',
    CARTAO_CREDITO: 'Cartão de crédito',
    CARTAO_DEBITO: 'Cartão de débito',
    TRANSFERENCIA: 'Transferência',
  };
  return labels[method] || method || '—';
}

function formatReportCurrency(value) {
  const amount = Number(value);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number.isFinite(amount) ? amount : 0);
}

function formatReportInputDate(value) {
  if (!value) return '—';
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}

function formatReportTimestamp(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function Prontuario({ animal, appointment, user, onBack, onNotify }) {
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showVaccineForm, setShowVaccineForm] = useState(false);
  const [showPrescriptionForm, setShowPrescriptionForm] = useState(false);
  const [attendanceForm, setAttendanceForm] = useState({ queixa: '', anamnese: '', exame_fisico: '', diagnostico: '', conduta: '', peso: animal?.peso || '', temperatura: '', frequencia_cardiaca: '' });
  const [vaccineForm, setVaccineForm] = useState({ nome: '', lote: '', data_aplicacao: new Date().toISOString().slice(0, 10), proxima_dose: '', observacoes: '' });
  const [prescriptionForm, setPrescriptionForm] = useState({ medicamento: '', instrucoes: '', observacoes: '' });

  async function loadRecord() {
    if (!animal?.id) {
      setLoading(false);
      setError('Abra o prontuário a partir de uma consulta da agenda.');
      return;
    }
    setLoading(true);
    try {
      const data = await request(`/api/animais/${animal.id}/prontuario`);
      setRecord(data);
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadRecord(); }, [animal?.id]);

  const patient = record?.animal || animal;
  const currentAttendance = record?.atendimentos?.find((item) => String(item.consulta_id) === String(appointment?.id)) || null;

  async function saveAttendance(event) {
    event.preventDefault();
    if (!appointment?.id) {
      setError('Selecione uma consulta na agenda antes de registrar o atendimento.');
      return;
    }
    try {
      await request('/api/atendimentos', {
        method: 'POST',
        body: JSON.stringify({ ...attendanceForm, consulta_id: appointment.id }),
      });
      await loadRecord();
      onNotify('Atendimento registrado.');
    } catch (saveError) { setError(saveError.message); }
  }

  async function saveVaccination(event) {
    event.preventDefault();
    try {
      await request('/api/vacinacoes', {
        method: 'POST',
        body: JSON.stringify({ ...vaccineForm, animal_id: patient.id, atendimento_id: currentAttendance?.id }),
      });
      setShowVaccineForm(false);
      setVaccineForm({ nome: '', lote: '', data_aplicacao: new Date().toISOString().slice(0, 10), proxima_dose: '', observacoes: '' });
      await loadRecord();
      onNotify('Vacinação registrada.');
    } catch (saveError) { setError(saveError.message); }
  }

  async function savePrescription(event) {
    event.preventDefault();
    try {
      await request('/api/prescricoes', {
        method: 'POST',
        body: JSON.stringify({ ...prescriptionForm, atendimento_id: currentAttendance.id }),
      });
      setShowPrescriptionForm(false);
      setPrescriptionForm({ medicamento: '', instrucoes: '', observacoes: '' });
      await loadRecord();
      onNotify('Prescrição emitida.');
    } catch (saveError) { setError(saveError.message); }
  }

  async function concludeAttendance() {
    try {
      await request(`/api/atendimentos/${currentAttendance.id}/concluir`, { method: 'PATCH' });
      await loadRecord();
      onNotify('Atendimento concluído.');
    } catch (saveError) { setError(saveError.message); }
  }

  if (loading) return <div className="panel"><p>Carregando prontuário…</p></div>;
  if (!patient) return <div className="panel"><p className="error-message">{error || 'Animal não selecionado.'}</p><button className="outline-button" onClick={onBack}>Voltar à agenda</button></div>;

  return <section className="record-page">
    <button className="back-link" onClick={onBack}>‹ Voltar à agenda · {appointment ? formatShortDate(appointment.data_hora) : ''}</button>
    <div className="record-title-row"><div><h1>Prontuário de {patient.nome}</h1></div><span className="role-pill">Acesso clínico restrito</span></div>
    {error && <p className="error-message" role="alert">{error}</p>}
    <section className="patient-card">
      <div className="patient-avatar" aria-hidden="true">{patient.nome?.slice(0, 2).toUpperCase()}</div>
      <div className="patient-name"><h2>{patient.nome}</h2><p>{patient.especie || 'Espécie não informada'} · {patient.raca || 'Raça não informada'} · {patient.idade ? `${patient.idade} anos` : 'idade não informada'}</p><small>Cadastro #{patient.id} · {patient.peso ? `${patient.peso} kg` : 'peso não informado'}</small></div>
      <div className="patient-divider" />
      <div className="patient-meta"><small>TUTOR VINCULADO</small><strong>{patient.tutores?.nome || 'Tutor não informado'}</strong><span>{patient.tutores?.telefone || ''}</span></div>
      <div className="patient-meta"><small>CONSULTA SELECIONADA</small><strong>{appointment ? `${formatShortDate(appointment.data_hora)} · ${formatTime(appointment.data_hora)}` : 'Nenhuma consulta selecionada'}</strong><span>{user?.nome}</span></div>
    </section>
    <div className="record-notice">Política de acesso: acesso veterinário auditado. O histórico é carregado do banco de dados.</div>
    <div className="record-grid">
      <aside className="care-line-card"><h2>Linha do cuidado</h2><p>Histórico clínico registrado.</p><div className="timeline">
        {(record?.atendimentos || []).map((item) => <div className={`timeline-item ${String(item.id) === String(currentAttendance?.id) ? 'current' : ''}`} key={`attendance-${item.id}`}><small>{formatShortDate(item.created_at)}</small><strong>{item.queixa}</strong><span>{item.diagnostico || `Consulta ${item.status === 'CONCLUIDO' ? 'concluída' : 'em andamento'}`}</span></div>)}
        {(record?.vacinacoes || []).map((item) => <div className="timeline-item" key={`vaccine-${item.id}`}><small>{formatShortDate(item.data_aplicacao)}</small><strong>Vacinação · {item.nome}</strong><span>{item.proxima_dose ? `Próxima dose: ${formatShortDate(item.proxima_dose)}` : item.lote || ''}</span></div>)}
        {!record?.atendimentos?.length && !record?.vacinacoes?.length && <EmptyState text="Ainda não há registros clínicos." />}
      </div></aside>
      <section className="current-visit">
        <div className="visit-heading"><div><h2>Atendimento atual</h2><p>{appointment ? `${formatShortDate(appointment.data_hora)} · ${formatTime(appointment.data_hora)} · ${user?.nome}` : 'Selecione uma consulta na agenda'}</p></div><span className="schedule-status">{currentAttendance?.status === 'CONCLUIDO' ? 'Concluído' : currentAttendance ? 'Em atendimento' : 'Novo'}</span></div>
        {currentAttendance ? <>
          <div className="visit-field"><strong>Queixa e anamnese</strong><p>{currentAttendance.queixa}{currentAttendance.anamnese ? ` — ${currentAttendance.anamnese}` : ''}</p></div>
          <div className="vitals"><div><small>Peso</small><strong>{currentAttendance.peso ? `${currentAttendance.peso} kg` : '—'}</strong></div><div><small>Temperatura</small><strong>{currentAttendance.temperatura ? `${currentAttendance.temperatura} °C` : '—'}</strong></div><div><small>Frequência cardíaca</small><strong>{currentAttendance.frequencia_cardiaca ? `${currentAttendance.frequencia_cardiaca} bpm` : '—'}</strong></div></div>
          {['exame_fisico', 'diagnostico', 'conduta'].map((field) => <div className="visit-field" key={field}><strong>{fieldLabel(field)}</strong><p>{currentAttendance[field] || 'Não registrado.'}</p></div>)}
          {currentAttendance.status !== 'CONCLUIDO' && <button className="outline-button" onClick={concludeAttendance}>Concluir atendimento</button>}
        </> : <form className="entity-form" onSubmit={saveAttendance}>
          <h3>Registrar consulta clínica</h3>
          {[
            ['queixa', 'Queixa principal', true], ['anamnese', 'Anamnese', false],
            ['exame_fisico', 'Exame físico', false], ['diagnostico', 'Diagnóstico', false], ['conduta', 'Conduta e acompanhamento', false],
          ].map(([field, label, required]) => <label key={field}>{label}<textarea value={attendanceForm[field]} onChange={(event) => setAttendanceForm({ ...attendanceForm, [field]: event.target.value })} required={required} rows="2" /></label>)}
          <div className="form-grid">{[['peso', 'Peso (kg)'], ['temperatura', 'Temperatura °C'], ['frequencia_cardiaca', 'Frequência cardíaca']].map(([field, label]) => <label key={field}>{label}<input type="number" step="0.1" min="0" value={attendanceForm[field]} onChange={(event) => setAttendanceForm({ ...attendanceForm, [field]: event.target.value })} /></label>)}</div>
          <button className="orange-button" disabled={!appointment?.id}>Salvar atendimento</button>
        </form>}
        {currentAttendance && <section className="prescription-list"><h3>Prescrições deste atendimento</h3>{(currentAttendance.prescricoes || []).map((item) => <div className="side-item" key={item.id}><strong>{item.medicamento}</strong><span>{item.instrucoes}</span></div>)}
          {currentAttendance.status !== 'CONCLUIDO' && <button className="outline-button" onClick={() => setShowPrescriptionForm(!showPrescriptionForm)}>Emitir prescrição</button>}
          {showPrescriptionForm && <form className="entity-form" onSubmit={savePrescription}><label>Medicamento<input value={prescriptionForm.medicamento} onChange={(event) => setPrescriptionForm({ ...prescriptionForm, medicamento: event.target.value })} required /></label><label>Instruções<textarea value={prescriptionForm.instrucoes} onChange={(event) => setPrescriptionForm({ ...prescriptionForm, instrucoes: event.target.value })} required rows="3" /></label><label>Observações<textarea value={prescriptionForm.observacoes} onChange={(event) => setPrescriptionForm({ ...prescriptionForm, observacoes: event.target.value })} rows="2" /></label><button className="orange-button">Salvar prescrição</button></form>}
        </section>}
      </section>
      <aside className="record-aside">
        <section className="record-side-card"><h2>Vacinação</h2><small>REGISTROS DO ANIMAL</small>
          {(record?.vacinacoes || []).map((item) => <div className="side-item" key={item.id}><strong>{item.nome}</strong><span>Aplicada em {formatShortDate(item.data_aplicacao)} · Lote {item.lote || 'não informado'}</span>{item.proxima_dose && <span>Próxima dose: {formatShortDate(item.proxima_dose)}</span>}</div>)}
          {!record?.vacinacoes?.length && <EmptyState text="Nenhuma vacina registrada." />}
          <button className="outline-button full" onClick={() => setShowVaccineForm(!showVaccineForm)}>Registrar vacina</button>
          {showVaccineForm && <form className="entity-form" onSubmit={saveVaccination}><label>Vacina<input value={vaccineForm.nome} onChange={(event) => setVaccineForm({ ...vaccineForm, nome: event.target.value })} required /></label><label>Lote<input value={vaccineForm.lote} onChange={(event) => setVaccineForm({ ...vaccineForm, lote: event.target.value })} /></label><label>Data de aplicação<input type="date" value={vaccineForm.data_aplicacao} onChange={(event) => setVaccineForm({ ...vaccineForm, data_aplicacao: event.target.value })} required /></label><label>Próxima dose<input type="date" value={vaccineForm.proxima_dose} onChange={(event) => setVaccineForm({ ...vaccineForm, proxima_dose: event.target.value })} /></label><button className="outline-button full">Salvar vacinação</button></form>}
        </section>
      </aside>
    </div>
  </section>;
}

function EntityForm({ title, fields, values, onChange, onSubmit, onCancel }) {
  return <form className="entity-form" onSubmit={onSubmit}><h3>{title}</h3><div className="form-grid">{fields.map((field) => <label key={field}>{fieldLabel(field)}<input type={field === 'email' ? 'email' : 'text'} value={values[field]} onChange={(event) => onChange({ ...values, [field]: event.target.value })} required={field === 'nome'} /></label>)}</div><FormActions onCancel={onCancel} /></form>;
}

function FormActions({ onCancel }) { return <div className="form-actions"><button type="button" className="button secondary" onClick={onCancel}>Cancelar</button><button type="submit" className="button primary">Salvar</button></div>; }
function EmptyState({ text }) { return <div className="empty-state">{text}</div>; }
function roleLabel(role) { return ({ ADMIN: 'Administrador', RECEP: 'Recepcionista', VET: 'Veterinário' })[role] || role; }
function pageTitle(section) { return ({ 'visao-geral': 'Visão geral', tutores: 'Tutores', animais: 'Animais', agenda: 'Agenda' })[section]; }
function fieldLabel(field) { return ({ nome: 'Nome', telefone: 'Telefone', email: 'E-mail', cpf: 'CPF', especie: 'Espécie', raca: 'Raça', idade: 'Idade', peso: 'Peso (kg)', exame_fisico: 'Exame físico', diagnostico: 'Diagnóstico', conduta: 'Conduta e acompanhamento' })[field] || field; }
function formatTime(value) { return value ? new Date(value).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : ''; }
function formatDate(value) { return new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); }
function formatLongDate(value) { return new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }); }
function formatShortDate(value) { return new Date(value).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
function currency(value) { return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
function findAvailableSlot(appointments) {
  const occupied = appointments
    .filter((appointment) => appointment.status !== 'CANCELADA')
    .map((appointment) => {
      const date = new Date(appointment.data_hora);
      return date.getHours() * 60 + date.getMinutes();
    });
  return appointmentTimeSlots.find((slot) => {
    const [hours, minutes] = slot.split(':').map(Number);
    const slotStart = hours * 60 + minutes;
    return !occupied.some((appointmentStart) => slotStart < appointmentStart + 30 && appointmentStart < slotStart + 30);
  }) || '';
}
function getScheduleRows(appointments, availableSlot = '') {
  const rows = appointments.map((item) => ({ type: 'appointment', time: formatTime(item.data_hora), sortValue: item.data_hora, item }));
  if (availableSlot) rows.push({ type: 'free', time: availableSlot, sortValue: availableSlot });
  return rows.sort((left, right) => left.sortValue.localeCompare(right.sortValue));
}
function shiftDate(value, amount, setDate) {
  const next = new Date(`${value}T12:00:00`);
  next.setDate(next.getDate() + amount);
  setDate(next.toISOString().slice(0, 10));
}

export default App;
