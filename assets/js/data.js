/* ===== Mock dataset + domain constants — mirrors React data/mock.ts + stages.ts =====
   Deterministic (seeded) so the dataset is stable across reloads/builds.
   Exposes global.Data with EQUIPMENT/PANELS/INVERTERS, LEADS, PROPOSALS,
   PROJECTS, SYSTEMS, CLIENTS, the simulation constants and LEAD_STAGES etc. */
(function (global) {
  // Curated Unsplash sets por tema (IDs verificados). solar = painéis/telhados,
  // people = clientes/leads. Determinístico por seed.
  const IMG = {
    solar: ['1509391366360-2e959784a276', '1497440001374-f26997328c1b', '1565098772267-60af42b81ef2', '1624397640148-949b1732bb0a', '1551135049-8a33b5883817', '1590859808308-3d2d9c515b1a', '1619468129361-605ebea04b44', '1594818379496-da1e345b0ded', '1620641788421-7a1c342ea42e'],
    people: ['1500648767791-00dcc994a43e', '1494790108377-be9c29b29330', '1507003211169-0a1dd7228f2d', '1438761681033-6461ffad8d80', '1633332755192-727a05c4013d', '1573496359142-b8d87734a5a2'],
  };
  function imgHash(s) { s = String(s); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function imgCategory(seed) {
    var s = String(seed).toLowerCase();
    if (/client|user|person|team|member|author|testi|review|avatar|profile|staff/.test(s)) return 'people';
    return 'solar';
  }
  function unsplash(id, w, h) {
    return `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=70&auto=format`;
  }
  /** Photo URL relevante ao tema solar (determinístico via slug + index). */
  function photoUrl(slug, i, w, h) {
    w = w || 800; h = h || 600;
    var ids = IMG[imgCategory(slug)] || IMG.solar;
    return unsplash(ids[imgHash(slug + '-' + (i || 0)) % ids.length], w, h);
  }
  var av = function (seed) { return unsplash(IMG.people[imgHash('client-' + seed) % IMG.people.length], 120, 120); };

  // ---- Simulation constants (stages.ts) ----
  const TARIFF = 0.92; // R$/kWh
  const SUN_HOURS = 4.6; // HSP
  const KWH_PER_KWP_MONTH = SUN_HOURS * 30 * 0.78; // ≈ 107.6
  const COST_PER_KWP = 4200;
  const MIN_BILL_KWH = 50;
  const CO2_PER_KWH = 0.0817;

  const LEAD_STAGES = [
    { id: 'novo', color: '#465fff' },
    { id: 'contatado', color: '#0ba5ec' },
    { id: 'proposta', color: '#f79009' },
    { id: 'fechado', color: '#12b76a' },
    { id: 'perdido', color: '#f04438' },
  ];
  const PROPOSAL_STATUSES = ['rascunho', 'enviada', 'aceita', 'recusada'];
  const PROJECT_STATUSES = ['homologacao', 'instalacao', 'concluido'];
  const PROJECT_TIMELINE = ['homologacao', 'instalacao', 'concluido'];
  const TEAMS = ['Equipe Alpha', 'Equipe Bravo', 'Equipe Charlie', 'Equipe Delta'];

  function getLeadStage(id) {
    return LEAD_STAGES.find((s) => s.id === id) || LEAD_STAGES[0];
  }

  // ---- core simulate() (query.ts) — pure + deterministic ----
  function simulate(bill, panelWp) {
    panelWp = panelWp || 550;
    const safeBill = Math.max(bill, 0);
    const consumptionKwh = Math.max(safeBill / TARIFF, 0);
    const targetGen = Math.max(consumptionKwh - MIN_BILL_KWH, consumptionKwh * 0.95);
    const kwpRaw = targetGen / KWH_PER_KWP_MONTH;
    const panels = Math.max(1, Math.round((kwpRaw * 1000) / panelWp));
    const kwp = Math.round(((panels * panelWp) / 1000) * 100) / 100;
    const generation = Math.round(kwp * KWH_PER_KWP_MONTH);
    const investment = Math.round(kwp * COST_PER_KWP);
    const offsetKwh = Math.min(generation, Math.max(consumptionKwh - MIN_BILL_KWH, 0));
    const monthlySaving = Math.round(offsetKwh * TARIFF);
    const annualSaving = monthlySaving * 12;
    const paybackMonths = monthlySaving > 0 ? Math.round(investment / monthlySaving) : 0;
    const saving25y = Math.round(annualSaving * 25 - investment);
    const co2PerYear = Math.round(generation * 12 * CO2_PER_KWH);
    return {
      consumptionKwh: Math.round(consumptionKwh),
      kwp,
      panels,
      generation,
      investment,
      monthlySaving,
      annualSaving,
      paybackMonths,
      saving25y,
      co2PerYear,
    };
  }

  // ---- deterministic PRNG ----
  function mulberry32(seed) {
    let a = seed;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = mulberry32(20260531);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const between = (min, max) => min + rng() * (max - min);
  const daysAgo = (days) => new Date(Date.now() - days * 86400000).toISOString();
  const daysAhead = (days) => new Date(Date.now() + days * 86400000).toISOString();

  // ---- Equipment ----
  const EQUIPMENT = [
    { id: 'eq-p1', kind: 'painel', brand: 'Canadian Solar', model: 'HiKu7 550W', power: 550 },
    { id: 'eq-p2', kind: 'painel', brand: 'JA Solar', model: 'DeepBlue 4.0 555W', power: 555 },
    { id: 'eq-p3', kind: 'painel', brand: 'Trina Solar', model: 'Vertex S+ 575W', power: 575 },
    { id: 'eq-p4', kind: 'painel', brand: 'Jinko Solar', model: 'Tiger Neo 580W', power: 580 },
    { id: 'eq-p5', kind: 'painel', brand: 'BYD', model: 'MLK-36 540W', power: 540 },
    { id: 'eq-i1', kind: 'inversor', brand: 'Growatt', model: 'MIN 5000TL-X', power: 5 },
    { id: 'eq-i2', kind: 'inversor', brand: 'Fronius', model: 'Primo 8.2', power: 8.2 },
    { id: 'eq-i3', kind: 'inversor', brand: 'SMA', model: 'Sunny Tripower 10', power: 10 },
    { id: 'eq-i4', kind: 'inversor', brand: 'WEG', model: 'SIW300H 15kW', power: 15 },
    { id: 'eq-i5', kind: 'inversor', brand: 'Huawei', model: 'SUN2000 20KTL', power: 20 },
  ];
  const PANELS = EQUIPMENT.filter((e) => e.kind === 'painel');
  const INVERTERS = EQUIPMENT.filter((e) => e.kind === 'inversor');

  function inverterFor(kwp) {
    const sorted = INVERTERS.slice().sort((a, b) => a.power - b.power);
    return sorted.find((i) => i.power >= kwp * 0.8) || sorted[sorted.length - 1];
  }

  // ---- People / places ----
  const FIRST = ['Marina', 'Rafael', 'Beatriz', 'Lucas', 'Camila', 'Felipe', 'Juliana', 'Thiago', 'Larissa', 'Bruno',
    'Patrícia', 'Gustavo', 'Aline', 'Rodrigo', 'Fernanda', 'Diego', 'Carolina', 'André', 'Vanessa', 'Marcelo',
    'Renata', 'Eduardo', 'Letícia', 'Vinícius', 'Sofia', 'Henrique', 'Gabriela', 'Leonardo', 'Isabela', 'Pedro'];
  const LAST = ['Almeida', 'Souza', 'Oliveira', 'Costa', 'Pereira', 'Lima', 'Carvalho', 'Ribeiro', 'Gomes', 'Martins',
    'Rocha', 'Barbosa', 'Araújo', 'Fernandes', 'Cardoso', 'Teixeira', 'Moreira', 'Nunes', 'Mendes', 'Freitas'];
  const CITIES = [
    ['Campinas', 'SP'], ['Ribeirão Preto', 'SP'], ['Sorocaba', 'SP'], ['São José dos Campos', 'SP'],
    ['Belo Horizonte', 'MG'], ['Uberlândia', 'MG'], ['Curitiba', 'PR'], ['Londrina', 'PR'],
    ['Goiânia', 'GO'], ['Brasília', 'DF'], ['Fortaleza', 'CE'], ['Recife', 'PE'],
    ['Florianópolis', 'SC'], ['Joinville', 'SC'], ['Porto Alegre', 'RS'], ['Salvador', 'BA'],
  ];
  const ROOFS = ['ceramico', 'metalico', 'laje', 'fibrocimento', 'solo'];
  const ORIGINS = ['site', 'indicacao', 'anuncio', 'feira', 'whatsapp'];

  function fullName(i) {
    return `${FIRST[i % FIRST.length]} ${LAST[(i * 3) % LAST.length]}`;
  }
  function emailFor(name, i) {
    const handle = name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '.');
    return `${handle}${i}@email.com`;
  }
  function phoneFor(i) {
    const ddd = 11 + (i % 80);
    const a = 90000 + Math.floor(rng() * 9999);
    const b = 1000 + Math.floor(rng() * 8999);
    return `(${ddd}) 9${a.toString().slice(0, 4)}-${b}`;
  }

  // ---- Leads (~30) ----
  const LEAD_STATUS_PLAN = []
    .concat(Array(7).fill('novo'))
    .concat(Array(6).fill('contatado'))
    .concat(Array(6).fill('proposta'))
    .concat(Array(7).fill('fechado'))
    .concat(Array(4).fill('perdido'));

  function buildLeads() {
    const leads = [];
    LEAD_STATUS_PLAN.forEach((status, i) => {
      const name = fullName(i);
      const cs = CITIES[i % CITIES.length];
      const created = status === 'novo' ? Math.floor(between(0, 10)) : Math.floor(between(8, 180));
      leads.push({
        id: `lead-${i + 1}`,
        name,
        email: emailFor(name, i + 1),
        phone: phoneFor(i),
        city: cs[0],
        state: cs[1],
        bill: Math.round(between(180, 1900) / 10) * 10,
        roof: ROOFS[i % ROOFS.length],
        status,
        origin: ORIGINS[(i * 2) % ORIGINS.length],
        createdAt: daysAgo(created),
        note: i % 4 === 0 ? 'Cliente interessado em incluir baterias na proposta.' : undefined,
      });
    });
    return leads.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }
  const LEADS = buildLeads();

  // ---- Proposals (~24) ----
  function buildProposals() {
    const proposals = [];
    const eligible = LEADS.filter((l) => l.status === 'proposta' || l.status === 'fechado' || l.status === 'perdido');
    let seq = 0;
    for (const lead of eligible) {
      const sim = simulate(lead.bill, pick(PANELS).power);
      const panel = pick(PANELS);
      const inv = inverterFor(sim.kwp);
      seq++;
      let status;
      if (lead.status === 'fechado') status = 'aceita';
      else if (lead.status === 'perdido') status = 'recusada';
      else status = rng() > 0.4 ? 'enviada' : 'rascunho';
      proposals.push({
        id: `prop-${seq}`,
        leadId: lead.id,
        client: lead.name,
        city: lead.city,
        kwp: sim.kwp,
        panels: sim.panels,
        panelModel: `${panel.brand} ${panel.model}`,
        inverter: `${inv.brand} ${inv.model}`,
        investment: sim.investment,
        monthlySaving: sim.monthlySaving,
        annualSaving: sim.annualSaving,
        paybackMonths: sim.paybackMonths,
        generation: sim.generation,
        status,
        createdAt: daysAgo(Math.floor(between(2, 150))),
      });
    }
    const contatados = LEADS.filter((l) => l.status === 'contatado');
    while (proposals.length < 24) {
      const lead = pick(contatados);
      const sim = simulate(lead.bill, pick(PANELS).power);
      const panel = pick(PANELS);
      const inv = inverterFor(sim.kwp);
      seq++;
      proposals.push({
        id: `prop-${seq}`,
        leadId: lead.id,
        client: lead.name,
        city: lead.city,
        kwp: sim.kwp,
        panels: sim.panels,
        panelModel: `${panel.brand} ${panel.model}`,
        inverter: `${inv.brand} ${inv.model}`,
        investment: sim.investment,
        monthlySaving: sim.monthlySaving,
        annualSaving: sim.annualSaving,
        paybackMonths: sim.paybackMonths,
        generation: sim.generation,
        status: rng() > 0.5 ? 'enviada' : 'rascunho',
        createdAt: daysAgo(Math.floor(between(1, 60))),
      });
    }
    return proposals.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }
  const PROPOSALS = buildProposals();

  // ---- Projects (~16) ----
  function buildProjects() {
    const accepted = PROPOSALS.filter((p) => p.status === 'aceita');
    const statuses = ['homologacao', 'instalacao', 'concluido'];
    const projects = [];
    accepted.forEach((p, i) => {
      const status = statuses[i % statuses.length];
      const progress = status === 'concluido' ? 100 : status === 'instalacao' ? Math.round(between(45, 85)) : Math.round(between(10, 40));
      const start = Math.floor(between(15, 120));
      projects.push({
        id: `proj-${i + 1}`,
        proposalId: p.id,
        client: p.client,
        city: p.city,
        kwp: p.kwp,
        status,
        team: TEAMS[i % TEAMS.length],
        startDate: daysAgo(start),
        endDate: status === 'concluido' ? daysAgo(Math.floor(between(1, start - 5))) : daysAhead(Math.floor(between(5, 45))),
        progress,
      });
    });
    return projects;
  }
  const PROJECTS = buildProjects();

  // ---- Monitored systems (~12) ----
  function buildSystems() {
    const done = PROJECTS.filter((p) => p.status === 'concluido');
    const pool = done.concat(PROJECTS.filter((p) => p.status === 'instalacao'));
    const systems = [];
    for (let i = 0; i < 12 && i < pool.length; i++) {
      const proj = pool[i];
      const monthlyKwh = Math.round(proj.kwp * 108 * between(0.92, 1.08));
      const dailyKwh = Math.round((monthlyKwh / 30) * between(0.8, 1.2));
      const monthsOnline = Math.floor(between(3, 30));
      const totalKwh = Math.round(monthlyKwh * monthsOnline);
      const performance = Math.round(between(86, 99) * 10) / 10;
      systems.push({
        id: `sys-${i + 1}`,
        projectId: proj.id,
        client: proj.client,
        city: proj.city,
        kwp: proj.kwp,
        panels: Math.round((proj.kwp * 1000) / 550),
        panelModel: pick(PANELS).model,
        inverter: pick(INVERTERS).model,
        dailyKwh,
        monthlyKwh,
        totalKwh,
        savings: Math.round(totalKwh * 0.92),
        co2Avoided: Math.round(totalKwh * 0.0817),
        performance,
        onlineSince: daysAgo(monthsOnline * 30),
      });
    }
    return systems;
  }
  const SYSTEMS = buildSystems();

  // ---- Clients (closed leads) ----
  function buildClients() {
    return LEADS.filter((l) => l.status === 'fechado').map((l, i) => ({
      id: `client-${i + 1}`,
      leadId: l.id,
      name: l.name,
      email: l.email,
      phone: l.phone,
      city: l.city,
      state: l.state,
      since: daysAgo(Math.floor(between(20, 200))),
      avatar: av(i + 1),
    }));
  }
  const CLIENTS = buildClients();

  global.Data = {
    // constants
    TARIFF,
    SUN_HOURS,
    KWH_PER_KWP_MONTH,
    COST_PER_KWP,
    MIN_BILL_KWH,
    CO2_PER_KWH,
    LEAD_STAGES,
    PROPOSAL_STATUSES,
    PROJECT_STATUSES,
    PROJECT_TIMELINE,
    TEAMS,
    ROOFS,
    ORIGINS,
    getLeadStage,
    simulate,
    photoUrl,
    unsplash,
    // catalogue + dataset
    EQUIPMENT,
    PANELS,
    INVERTERS,
    LEADS,
    PROPOSALS,
    PROJECTS,
    SYSTEMS,
    CLIENTS,
  };
})(window);
