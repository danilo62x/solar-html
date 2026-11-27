/* ===== Derived queries — mirrors React data/query.ts =====
   Pure functions over the in-memory dataset: simulate, lead filtering/funnel,
   proposal filtering/donut, dashboard metrics, generation series, pagination. */
(function (global) {
  const D = global.Data;

  const EMPTY_LEAD_FILTERS = { query: '', status: '', origin: '' };
  const EMPTY_PROPOSAL_FILTERS = { query: '', status: '' };

  // 12-month projection of cumulative savings vs the up-front investment.
  function paybackSeries(result, years) {
    years = years || 6;
    const out = [];
    for (let y = 0; y <= years; y++) {
      out.push({ date: String(y), value: result.annualSaving * y - result.investment });
    }
    return out;
  }

  function filterLeads(list, f) {
    const q = (f.query || '').trim().toLowerCase();
    return list.filter((l) => {
      if (q && !(l.name.toLowerCase().includes(q) || l.city.toLowerCase().includes(q) || l.email.toLowerCase().includes(q)))
        return false;
      if (f.status && l.status !== f.status) return false;
      if (f.origin && l.origin !== f.origin) return false;
      return true;
    });
  }

  function leadsByStage(list) {
    const out = {};
    D.LEAD_STAGES.forEach((s) => (out[s.id] = []));
    for (const l of list) {
      (out[l.status] = out[l.status] || []).push(l);
    }
    return out;
  }

  // Cumulative sales funnel (novo → fechado).
  function funnel(list) {
    const order = ['novo', 'contatado', 'proposta', 'fechado'];
    const byStage = leadsByStage(list);
    const reached = {
      novo: list.filter((l) => l.status !== 'perdido').length,
      contatado: byStage.contatado.length + byStage.proposta.length + byStage.fechado.length,
      proposta: byStage.proposta.length + byStage.fechado.length,
      fechado: byStage.fechado.length,
      perdido: byStage.perdido.length,
    };
    return order.map((status) => ({ status, count: reached[status] }));
  }

  function filterProposals(list, f) {
    const q = (f.query || '').trim().toLowerCase();
    return list.filter((p) => {
      if (q && !(p.client.toLowerCase().includes(q) || p.city.toLowerCase().includes(q))) return false;
      if (f.status && p.status !== f.status) return false;
      return true;
    });
  }

  function proposalsByStatus(list) {
    const statuses = ['rascunho', 'enviada', 'aceita', 'recusada'];
    return statuses.map((status) => ({ status, count: list.filter((p) => p.status === status).length }));
  }

  function isSameMonth(iso) {
    const d = new Date(iso);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }

  function metrics(leads, proposals, systems) {
    const sent = proposals.filter((p) => p.status === 'enviada' || p.status === 'aceita' || p.status === 'recusada');
    const accepted = proposals.filter((p) => p.status === 'aceita');
    const conversion = sent.length > 0 ? (accepted.length / sent.length) * 100 : 0;
    return {
      leads: leads.length,
      newLeads: leads.filter((l) => isSameMonth(l.createdAt)).length,
      proposalsSent: proposals.filter((p) => p.status === 'enviada').length,
      conversion,
      kwpSold: Math.round(accepted.reduce((s, p) => s + p.kwp, 0) * 10) / 10,
      totalGeneration: systems.reduce((s, m) => s + m.monthlyKwh, 0),
      totalSavings: systems.reduce((s, m) => s + m.savings, 0),
      co2Avoided: systems.reduce((s, m) => s + m.co2Avoided, 0),
    };
  }

  function monthKey(d) {
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), 1)).toISOString();
  }

  // Total monthly generation across all plants over a rolling window (kWh).
  function generationSeries(systems, back) {
    back = back == null ? 11 : back;
    const now = new Date();
    const seasonal = [1.12, 1.08, 1.04, 0.96, 0.88, 0.82, 0.85, 0.92, 1.0, 1.06, 1.1, 1.14];
    const base = systems.reduce((s, m) => s + m.monthlyKwh, 0);
    const out = [];
    for (let offset = -back; offset <= 0; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      const factor = seasonal[d.getMonth()];
      out.push({ date: monthKey(d), value: Math.round(base * factor) });
    }
    return out;
  }

  // Per-system daily generation curve for the last `days` (kWh/day).
  function dailySeries(system, days) {
    days = days || 30;
    const out = [];
    const avg = system.monthlyKwh / 30;
    let seed = system.id.length * 97 + 13;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const wobble = 0.7 + rnd() * 0.6;
      out.push({ date: d.toISOString(), value: Math.round(avg * wobble) });
    }
    return out;
  }

  function paginate(list, page, pageSize) {
    const start = (page - 1) * pageSize;
    return list.slice(start, start + pageSize);
  }

  global.Query = {
    EMPTY_LEAD_FILTERS,
    EMPTY_PROPOSAL_FILTERS,
    paybackSeries,
    filterLeads,
    leadsByStage,
    funnel,
    filterProposals,
    proposalsByStatus,
    metrics,
    generationSeries,
    dailySeries,
    paginate,
  };
})(window);
