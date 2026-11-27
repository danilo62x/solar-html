/* ===== Solar domain stores — mirrors React stores/solar.ts + stores/sim.ts =====
   Persisted to localStorage. Keys: "so-solar" (leads/proposals/projects/systems/
   clients + filters), "so-sim" (simulator inputs). */
(function (global) {
  const D = global.Data;
  const SOLAR_KEY = 'so-solar';
  const SIM_KEY = 'so-sim';

  let seq = 0;
  const uid = (prefix) => `${prefix}-new-${Date.now()}-${++seq}`;

  // ---------------- Solar store ----------------
  const defaults = () => ({
    leads: D.LEADS.slice(),
    proposals: D.PROPOSALS.slice(),
    projects: D.PROJECTS.slice(),
    systems: D.SYSTEMS.slice(),
    clients: D.CLIENTS.slice(),
    equipment: D.EQUIPMENT.slice(),
    leadFilters: Object.assign({}, global.Query.EMPTY_LEAD_FILTERS),
    proposalFilters: Object.assign({}, global.Query.EMPTY_PROPOSAL_FILTERS),
  });

  let state = defaults();
  const listeners = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(SOLAR_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        state = Object.assign(defaults(), {
          leads: p.leads || state.leads,
          proposals: p.proposals || state.proposals,
          projects: p.projects || state.projects,
          systems: p.systems || state.systems,
          clients: p.clients || state.clients,
          leadFilters: p.leadFilters || state.leadFilters,
          proposalFilters: p.proposalFilters || state.proposalFilters,
        });
      }
    } catch (_) {}
  }

  function persist() {
    try {
      localStorage.setItem(
        SOLAR_KEY,
        JSON.stringify({
          leads: state.leads,
          proposals: state.proposals,
          projects: state.projects,
          systems: state.systems,
          clients: state.clients,
          leadFilters: state.leadFilters,
          proposalFilters: state.proposalFilters,
        })
      );
    } catch (_) {}
  }

  function set(patch) {
    state = Object.assign({}, state, patch);
    persist();
    listeners.forEach((cb) => cb(state));
  }
  function get() {
    return state;
  }
  function subscribe(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }

  // ---- Leads ----
  function addLead(draft) {
    const lead = {
      id: uid('lead'),
      name: draft.name,
      email: draft.email,
      phone: draft.phone,
      city: draft.city,
      state: draft.state,
      bill: Math.abs(draft.bill),
      roof: draft.roof,
      status: 'novo',
      origin: draft.origin,
      createdAt: new Date().toISOString(),
      note: draft.note || undefined,
    };
    set({ leads: [lead].concat(state.leads) });
    return lead;
  }
  function setLeadStatus(id, status) {
    set({ leads: state.leads.map((l) => (l.id === id ? Object.assign({}, l, { status }) : l)) });
  }
  function updateLead(id, patch) {
    set({ leads: state.leads.map((l) => (l.id === id ? Object.assign({}, l, patch) : l)) });
  }
  function removeLead(id) {
    set({ leads: state.leads.filter((l) => l.id !== id) });
  }

  // ---- Proposals ----
  function createProposal(draft) {
    const proposal = Object.assign({ id: uid('prop') }, draft, { createdAt: new Date().toISOString() });
    set({ proposals: [proposal].concat(state.proposals) });
    const lead = state.leads.find((l) => l.id === draft.leadId);
    if (lead && (lead.status === 'novo' || lead.status === 'contatado')) {
      setLeadStatus(lead.id, 'proposta');
    }
    return proposal;
  }
  function updateProposal(id, patch) {
    set({ proposals: state.proposals.map((p) => (p.id === id ? Object.assign({}, p, patch) : p)) });
  }
  function setProposalStatus(id, status) {
    set({ proposals: state.proposals.map((p) => (p.id === id ? Object.assign({}, p, { status }) : p)) });
    if (status === 'aceita') {
      const prop = state.proposals.find((p) => p.id === id);
      if (prop) setLeadStatus(prop.leadId, 'fechado');
    }
  }
  function removeProposal(id) {
    set({ proposals: state.proposals.filter((p) => p.id !== id) });
  }

  // ---- Projects ----
  function advanceProjectStatus(id) {
    set({
      projects: state.projects.map((p) => {
        if (p.id !== id) return p;
        const idx = D.PROJECT_STATUSES.indexOf(p.status);
        const next = D.PROJECT_STATUSES[Math.min(idx + 1, D.PROJECT_STATUSES.length - 1)];
        const progress = next === 'concluido' ? 100 : next === 'instalacao' ? Math.max(p.progress, 60) : p.progress;
        return Object.assign({}, p, { status: next, progress });
      }),
    });
  }

  // ---- Filters ----
  function setLeadFilters(patch) {
    set({ leadFilters: Object.assign({}, state.leadFilters, patch) });
  }
  function resetLeadFilters() {
    set({ leadFilters: Object.assign({}, global.Query.EMPTY_LEAD_FILTERS) });
  }
  function setProposalFilters(patch) {
    set({ proposalFilters: Object.assign({}, state.proposalFilters, patch) });
  }
  function resetProposalFilters() {
    set({ proposalFilters: Object.assign({}, global.Query.EMPTY_PROPOSAL_FILTERS) });
  }

  load();

  global.Solar = {
    get,
    set,
    subscribe,
    addLead,
    setLeadStatus,
    updateLead,
    removeLead,
    createProposal,
    updateProposal,
    setProposalStatus,
    removeProposal,
    advanceProjectStatus,
    setLeadFilters,
    resetLeadFilters,
    setProposalFilters,
    resetProposalFilters,
  };

  // ---------------- Simulator store ----------------
  const DEFAULT_SIM_INPUTS = { bill: 450, city: '', roof: 'ceramico' };
  let simInputs = Object.assign({}, DEFAULT_SIM_INPUTS);
  try {
    const raw = localStorage.getItem(SIM_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && p.inputs) simInputs = Object.assign({}, DEFAULT_SIM_INPUTS, p.inputs);
    }
  } catch (_) {}
  let simResult = D.simulate(simInputs.bill);

  function persistSim() {
    try {
      localStorage.setItem(SIM_KEY, JSON.stringify({ inputs: simInputs }));
    } catch (_) {}
  }

  global.Sim = {
    getInputs: () => simInputs,
    getResult: () => simResult,
    setBill(bill) {
      simInputs = Object.assign({}, simInputs, { bill });
      simResult = D.simulate(bill);
      persistSim();
    },
    setCity(city) {
      simInputs = Object.assign({}, simInputs, { city });
      persistSim();
    },
    setRoof(roof) {
      simInputs = Object.assign({}, simInputs, { roof });
      persistSim();
    },
    reset() {
      simInputs = Object.assign({}, DEFAULT_SIM_INPUTS);
      simResult = D.simulate(simInputs.bill);
      persistSim();
    },
  };
})(window);
