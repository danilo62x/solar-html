/* ===== Solar layout (three shells) + shared component library =====
   PUBLIC shell (navbar + footer), APP shell (sidebar + topbar, guarded) for
   app-*.html, or BLANK shell (auth / 404). Chooses by <body data-shell>.
   Exposes UI.* render helpers mirroring the React solar components. */
(function (global) {
  const SHELL = (document.body.getAttribute('data-shell') || 'public').toLowerCase();

  function t(key, opts) {
    return global.I18n ? global.I18n.t(key, opts) : key;
  }
  function lang() {
    return global.I18n ? global.I18n.getLang() : 'pt-BR';
  }
  const F = global.Format;
  const fmt = (v) => F.formatCurrency(v, lang());
  const fmtCompact = (v) => F.formatCompactCurrency(v, lang());
  const fmtKwh = (v, d) => F.formatKwh(v, lang(), d);
  const fmtKwp = (v) => F.formatKwp(v, lang());
  const fmtPercent = (v, d) => F.formatPercent(v, lang(), d);
  const fmtCo2 = (v) => F.formatCo2(v, lang());
  const fmtPayback = (v) => F.formatPayback(v, lang());
  const fmtDate = (v) => F.formatDate(v, lang());
  const fmtMonth = (v) => F.formatMonth(v, lang());

  const LANGS = global.I18n ? global.I18n.LANGUAGES : [{ code: 'pt-BR', flag: '🇧🇷', label: 'Português' }];

  (function loadScriptsOnce() {
    ['assets/js/pwa.js'].forEach((src) => {
      if (!document.querySelector(`script[src="${src}"]`)) {
        const sc = document.createElement('script');
        sc.src = src;
        document.head.appendChild(sc);
      }
    });
  })();

  // ============================================================
  // Generic helpers
  // ============================================================
  function langMenu() {
    return LANGS.map(
      (l) =>
        `<button type="button" class="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 ${
          l.code === lang() ? 'font-medium text-brand-600' : 'text-body'
        }" data-action="set-lang" data-lang="${l.code}"><span>${l.flag}</span> ${l.label}${
          l.code === lang() ? icon('check', { size: 14, className: 'ml-auto' }) : ''
        }</button>`
    ).join('');
  }

  function langDropdown(id) {
    return (
      `<div class="relative" id="${id}"><button type="button" data-action="toggle-lang" data-menu="#${id}-menu" aria-label="${t(
        'common.theme'
      )}" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-base hover:bg-gray-50 dark:hover:bg-gray-800">${
        LANGS.find((l) => l.code === lang()).flag
      }</button><div id="${id}-menu" class="surface-card absolute right-0 mt-3 w-44 rounded-xl border py-1 shadow-theme-lg hidden z-50">${langMenu()}</div></div>`
    );
  }

  const BADGE_COLORS = {
    success: 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500',
    warning: 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500',
    error: 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500',
    brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400',
    gray: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  };
  function badge(label, color, ic) {
    color = color || 'gray';
    return `<span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
      BADGE_COLORS[color] || BADGE_COLORS.gray
    }">${ic ? icon(ic, { size: 12 }) : ''}${label}</span>`;
  }

  // statusPill(kind, status) — kind: lead | proposal | project.
  const LEAD_MAP = {
    novo: { color: 'brand', icon: 'plus-circle' },
    contatado: { color: 'gray', icon: 'phone' },
    proposta: { color: 'warning', icon: 'file-text' },
    fechado: { color: 'success', icon: 'check-circle' },
    perdido: { color: 'error', icon: 'x' },
  };
  const PROPOSAL_MAP = {
    rascunho: { color: 'gray', icon: 'edit' },
    enviada: { color: 'brand', icon: 'send' },
    aceita: { color: 'success', icon: 'check-circle' },
    recusada: { color: 'error', icon: 'x' },
  };
  const PROJECT_MAP = {
    homologacao: { color: 'warning', icon: 'file-text' },
    instalacao: { color: 'brand', icon: 'solar-panel' },
    concluido: { color: 'success', icon: 'check-circle' },
  };
  function statusPill(kind, status) {
    const map = kind === 'lead' ? LEAD_MAP : kind === 'proposal' ? PROPOSAL_MAP : PROJECT_MAP;
    const cfg = map[status] || { color: 'gray', icon: 'info' };
    return badge(t(`${kind}Status.${status}`), cfg.color, cfg.icon);
  }

  const STATS_ACCENT = {
    brand: 'bg-brand-50 text-brand-500 dark:bg-brand-500/15',
    success: 'bg-success-50 text-success-600 dark:bg-success-500/15',
    warning: 'bg-warning-50 text-warning-600 dark:bg-warning-500/15',
    error: 'bg-error-50 text-error-500 dark:bg-error-500/15',
    info: 'bg-blue-light-50 text-blue-light-500 dark:bg-blue-light-500/15',
  };
  // kpiCard(o) — { title, value, icon, accent, hint }
  function kpiCard(o) {
    return (
      `<div class="surface-card rounded-2xl border p-5 shadow-theme-sm">` +
      `<div class="flex items-center justify-between">` +
      `<span class="flex h-11 w-11 items-center justify-center rounded-xl ${STATS_ACCENT[o.accent] || STATS_ACCENT.brand}">${icon(o.icon, { size: 20 })}</span>` +
      `</div>` +
      `<p class="mt-4 text-sm text-muted">${o.title}</p>` +
      `<h4 class="mt-1 text-2xl font-bold tabular-nums text-heading">${o.value}</h4>` +
      (o.hint ? `<p class="mt-1 text-xs text-muted">${o.hint}</p>` : '') +
      `</div>`
    );
  }

  function emptyState(o) {
    o = o || {};
    return (
      `<div class="surface-card flex flex-col items-center justify-center rounded-2xl border py-16 text-center">` +
      `<span class="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">${icon(o.icon || 'folder', { size: 28 })}</span>` +
      `<h3 class="mt-5 text-lg font-semibold text-heading">${o.title || ''}</h3>` +
      (o.description ? `<p class="mt-2 max-w-sm text-sm text-muted">${o.description}</p>` : '') +
      (o.action ? `<div class="mt-6">${o.action}</div>` : '') +
      `</div>`
    );
  }

  function breadcrumb(items) {
    const lis = items
      .map((item, i) => {
        const last = i === items.length - 1;
        const content =
          item.href && !last
            ? `<a href="${item.href}" class="text-muted transition hover:text-brand-600 dark:hover:text-brand-400">${item.label}</a>`
            : `<span ${last ? 'aria-current="page"' : ''} class="${last ? 'font-medium text-heading' : 'text-muted'}">${item.label}</span>`;
        const sep = !last ? icon('chevron-right', { size: 14, className: 'text-gray-400' }) : '';
        return `<li class="flex items-center gap-1.5">${content}${sep}</li>`;
      })
      .join('');
    return `<nav aria-label="Breadcrumb"><ol class="flex flex-wrap items-center gap-1.5 text-sm">${lis}</ol></nav>`;
  }

  // pageHeader(o) — { title, subtitle, crumbs, action }
  function pageHeader(o) {
    return (
      `<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">` +
      `<div>` +
      (o.crumbs && o.crumbs.length ? `<div class="mb-2">${breadcrumb(o.crumbs)}</div>` : '') +
      `<h1 class="text-2xl font-bold text-heading">${o.title}</h1>` +
      (o.subtitle ? `<p class="mt-1 text-sm text-muted">${o.subtitle}</p>` : '') +
      `</div>` +
      (o.action ? `<div class="shrink-0">${o.action}</div>` : '') +
      `</div>`
    );
  }

  // dataTable(o) — { columns:[{header,align}], rows:[[cell,...]], emptyText, footer }
  function dataTable(o) {
    const cols = o.columns || [];
    const rows = o.rows || [];
    const head = cols
      .map((c) => `<th class="px-5 py-3 font-medium ${c.align === 'right' ? 'text-right' : ''}">${c.header}</th>`)
      .join('');
    let body;
    if (!rows.length) {
      body = `<tr><td colspan="${cols.length}" class="px-5 py-12 text-center text-sm text-muted">${o.emptyText || t('common.noResults')}</td></tr>`;
    } else {
      body = rows
        .map(
          (cells) =>
            `<tr class="border-b border-themed last:border-0">${cells
              .map((cell, i) => `<td class="px-5 py-3 ${cols[i] && cols[i].align === 'right' ? 'text-right' : ''}">${cell}</td>`)
              .join('')}</tr>`
        )
        .join('');
    }
    return (
      `<div class="surface-card overflow-hidden rounded-2xl border shadow-theme-sm"><div class="overflow-x-auto"><table class="w-full text-left text-sm">` +
      `<thead><tr class="border-b border-themed text-muted">${head}</tr></thead><tbody>${body}</tbody></table></div>` +
      (o.footer || '') +
      `</div>`
    );
  }

  function pagination(page, pages) {
    if (pages <= 1) return '';
    return (
      `<div class="flex items-center justify-between border-t border-themed px-5 py-3"><span class="text-xs text-muted">${page} / ${pages}</span><div class="flex gap-2"><button type="button" data-page-prev ${
        page <= 1 ? 'disabled' : ''
      } class="flex h-9 items-center gap-1 rounded-lg border border-themed px-3 text-sm text-body disabled:opacity-40">${icon('chevron-right', {
        size: 14,
        className: 'rotate-180',
      })}${t('common.previous')}</button><button type="button" data-page-next ${
        page >= pages ? 'disabled' : ''
      } class="flex h-9 items-center gap-1 rounded-lg border border-themed px-3 text-sm text-body disabled:opacity-40">${t('common.next')}${icon('chevron-right', {
        size: 14,
      })}</button></div></div>`
    );
  }

  // filterBar(o) — { search, searchPlaceholder, selects:[{key,value,options:[{value,label}]}], showClear }
  const SELECT_CLASS = 'focus-ring h-10 rounded-lg border border-themed bg-transparent px-3 text-sm text-body';
  function filterBar(o) {
    o = o || {};
    const selects = (o.selects || [])
      .map((s) => {
        const opts = s.options
          .map((opt) => `<option value="${opt.value}" ${opt.value === s.value ? 'selected' : ''}>${opt.label}</option>`)
          .join('');
        return `<select class="${SELECT_CLASS}" data-filter="${s.key}">${opts}</select>`;
      })
      .join('');
    return (
      `<div class="surface-card flex flex-wrap items-center gap-2 rounded-xl border p-3">` +
      `<div class="relative min-w-[180px] flex-1"><span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">${icon('search', { size: 16 })}</span>` +
      `<input data-filter="query" value="${(o.search || '').replace(/"/g, '&quot;')}" placeholder="${o.searchPlaceholder || t('common.search')}" class="focus-ring h-10 w-full rounded-lg border border-themed bg-transparent py-2 pr-3 pl-9 text-sm text-body"/></div>` +
      selects +
      (o.showClear === false
        ? ''
        : `<button type="button" data-filter-clear class="focus-ring inline-flex h-10 items-center gap-1.5 rounded-lg border border-themed px-3 text-sm text-muted transition hover:text-body">${icon('refresh-cw', { size: 15 })} ${t('filters.clear')}</button>`) +
      `</div>`
    );
  }

  // tabs(items, active) — items: [{ label, icon, content }]
  function tabs(items, active) {
    active = active || 0;
    const heads = items
      .map(
        (it, i) =>
          `<button type="button" data-tab="${i}" class="-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            i === active ? 'border-brand-500 text-brand-600 dark:text-brand-400' : 'border-transparent text-muted hover:border-gray-300 hover:text-body dark:hover:border-gray-700'
          }">${it.icon ? icon(it.icon, { size: 16 }) : ''}${it.label}</button>`
      )
      .join('');
    return (
      `<div data-tabs><div class="flex gap-1 overflow-x-auto border-b border-themed no-scrollbar" role="tablist">${heads}</div>` +
      `<div data-tab-panel class="pt-5" role="tabpanel">${items[active] ? items[active].content : ''}</div></div>`
    );
  }

  // modal(id, opts) — { title, subtitle, body, footer, size }
  const MODAL_SIZE = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-5xl' };
  function modal(id, opts) {
    opts = opts || {};
    return (
      `<div id="${id}" class="fixed inset-0 z-[80] hidden" data-modal>` +
      `<div class="absolute inset-0 bg-gray-900/50" data-modal-close></div>` +
      `<div class="relative flex min-h-full items-center justify-center p-4"><div class="surface-card w-full ${
        MODAL_SIZE[opts.size] || MODAL_SIZE.md
      } rounded-2xl border shadow-theme-xl max-h-[90vh] overflow-y-auto">` +
      `<div class="flex items-start justify-between border-b border-themed px-6 py-4 sticky top-0 surface-card"><div><h2 class="text-lg font-semibold text-heading">${
        opts.title || ''
      }</h2>${opts.subtitle ? `<p class="mt-0.5 text-sm text-muted">${opts.subtitle}</p>` : ''}</div><button type="button" data-modal-close class="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-heading" aria-label="${t(
        'common.cancel'
      )}">${icon('x', { size: 20 })}</button></div>` +
      `<div class="px-6 py-5" data-modal-body>${opts.body || ''}</div>` +
      (opts.footer ? `<div class="flex justify-end gap-3 border-t border-themed px-6 py-4" data-modal-footer>${opts.footer}</div>` : '') +
      `</div></div></div>`
    );
  }
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }
  function closeModal(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (el) el.classList.add('hidden');
  }

  // drawer(id, opts) — { title, body, width }. Right-side panel.
  function drawer(id, opts) {
    opts = opts || {};
    return (
      `<div id="${id}" class="fixed inset-0 z-[80] hidden" data-drawer>` +
      `<div class="absolute inset-0 bg-gray-900/50" data-drawer-close></div>` +
      `<div class="surface-card absolute right-0 top-0 flex h-full w-full ${opts.width || 'max-w-md'} flex-col border-l shadow-theme-xl">` +
      `<div class="flex items-center justify-between border-b border-themed px-6 py-4"><h2 class="text-lg font-semibold text-heading">${
        opts.title || ''
      }</h2><button type="button" data-drawer-close class="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-heading" aria-label="${t(
        'common.cancel'
      )}">${icon('x', { size: 20 })}</button></div>` +
      `<div class="flex-1 overflow-y-auto px-6 py-5" data-drawer-body>${opts.body || ''}</div>` +
      `</div></div>`
    );
  }
  function openDrawer(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }
  function closeDrawer(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (el) el.classList.add('hidden');
  }

  // ============================================================
  // Solar render helpers
  // ============================================================
  // leadRow(lead, attrs) — compact list row (dashboard / pipeline lists).
  function leadRow(lead, attrs) {
    return (
      `<button type="button" ${attrs || ''} class="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-gray-50 dark:hover:bg-white/5">` +
      `<span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/15">${icon('user', { size: 18 })}</span>` +
      `<div class="min-w-0 flex-1"><p class="truncate text-sm font-medium text-heading">${lead.name}</p>` +
      `<p class="truncate text-xs text-muted">${lead.city}/${lead.state} · ${t('origin.' + lead.origin)}</p></div>` +
      `<div class="flex flex-col items-end gap-1"><span class="text-sm font-semibold text-heading">${fmt(lead.bill)}</span>${statusPill('lead', lead.status)}</div>` +
      `</button>`
    );
  }

  // proposalCard(p, attrs)
  function proposalMetric(ic, label, value) {
    return `<div><p class="flex items-center gap-1.5 text-xs text-muted">${icon(ic, { size: 13 })} ${label}</p><p class="mt-0.5 font-semibold text-heading">${value}</p></div>`;
  }
  function proposalCard(p, attrs) {
    return (
      `<button type="button" ${attrs || ''} class="surface-card flex w-full flex-col gap-4 rounded-2xl border p-5 text-left shadow-theme-sm transition hover:shadow-theme-md">` +
      `<div class="flex items-start justify-between gap-3"><div class="min-w-0"><p class="truncate text-sm font-semibold text-heading">${p.client}</p><p class="truncate text-xs text-muted">${p.city}</p></div>${statusPill('proposal', p.status)}</div>` +
      `<div class="grid grid-cols-2 gap-3 text-sm">` +
      proposalMetric('solar-panel', t('proposals.size'), fmtKwp(p.kwp)) +
      proposalMetric('dollar', t('proposals.investment'), fmt(p.investment)) +
      proposalMetric('trending-up', t('proposals.monthlySaving'), fmt(p.monthlySaving)) +
      proposalMetric('clock', t('proposals.payback'), fmtPayback(p.paybackMonths)) +
      `</div>` +
      `<div class="flex items-center justify-between border-t border-themed pt-3 text-xs text-muted"><span class="inline-flex items-center gap-1.5">${icon('zap', { size: 14 })} ${fmtKwh(p.generation)}/${t('simulator.perMonthShort')}</span><span>${p.panels} ${t('proposals.panels')}</span></div>` +
      `</button>`
    );
  }

  // projectRow(project, opts) — { advance:bool, attrs }
  function projectRow(p, opts) {
    opts = opts || {};
    const advanceBtn =
      p.status !== 'concluido' && opts.advance
        ? `<button type="button" data-advance="${p.id}" class="focus-ring inline-flex items-center gap-1 rounded-lg border border-themed px-2.5 py-1 font-medium text-brand-600 transition hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10">${t('projects.advance')} ${icon('arrow-right', { size: 13 })}</button>`
        : '';
    const doneDate =
      p.status === 'concluido'
        ? `<span class="inline-flex items-center gap-1.5 text-success-600 dark:text-success-500">${icon('check-circle', { size: 14 })} ${fmtDate(p.endDate)}</span>`
        : '';
    return (
      `<div ${opts.attrs || ''} class="surface-card flex flex-col gap-4 rounded-2xl border p-5 shadow-theme-sm">` +
      `<div class="flex items-start justify-between gap-3"><div class="flex items-center gap-3"><span class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15">${icon('solar-panel', { size: 20 })}</span><div><p class="text-sm font-semibold text-heading">${p.client}</p><p class="text-xs text-muted">${p.city} · ${fmtKwp(p.kwp)}</p></div></div>${statusPill('project', p.status)}</div>` +
      `<div><div class="mb-1 flex items-center justify-between text-xs text-muted"><span>${p.team}</span><span class="font-medium text-heading">${p.progress}%</span></div><div class="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"><div class="h-full rounded-full ${p.status === 'concluido' ? 'bg-success-500' : 'bg-brand-500'}" style="width:${p.progress}%"></div></div></div>` +
      `<div class="flex items-center justify-between border-t border-themed pt-3 text-xs text-muted"><span class="inline-flex items-center gap-1.5">${icon('calendar', { size: 14 })} ${fmtDate(p.startDate)}</span>${advanceBtn}${doneDate}</div>` +
      `</div>`
    );
  }

  const TIMELINE_ICON = { homologacao: 'file-text', instalacao: 'solar-panel', concluido: 'check-circle' };
  function projectTimeline(current, vertical) {
    const order = global.Data.PROJECT_TIMELINE;
    const currentIdx = order.indexOf(current);
    if (vertical) {
      return (
        `<ol class="space-y-4">` +
        order
          .map((stage, i) => {
            const done = i < currentIdx;
            const active = i === currentIdx;
            const reached = done || active;
            const dot = reached ? (active ? 'bg-brand-500 text-white' : 'bg-success-500 text-white') : 'bg-gray-100 text-gray-400 dark:bg-gray-800';
            return `<li class="flex items-start gap-3"><span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${dot}">${icon(done ? 'check' : TIMELINE_ICON[stage], { size: 16 })}</span><div><p class="text-sm font-medium ${reached ? 'text-heading' : 'text-muted'}">${t('projectStatus.' + stage)}</p><p class="text-xs text-muted">${t('projectTimeline.' + stage)}</p></div></li>`;
          })
          .join('') +
        `</ol>`
      );
    }
    return (
      `<ol class="flex items-center">` +
      order
        .map((stage, i) => {
          const done = i < currentIdx;
          const active = i === currentIdx;
          const reached = done || active;
          const dot = reached ? (active ? 'bg-brand-500 text-white' : 'bg-success-500 text-white') : 'bg-gray-100 text-gray-400 dark:bg-gray-800';
          const lineCls = i < currentIdx ? 'bg-success-500' : 'bg-gray-200 dark:bg-gray-700';
          const line = i < order.length - 1 ? `<span class="mx-2 h-0.5 flex-1 rounded ${lineCls}"></span>` : '';
          return `<li class="flex flex-1 items-center last:flex-none"><div class="flex flex-col items-center"><span class="flex h-9 w-9 items-center justify-center rounded-full ${dot}">${icon(done ? 'check' : TIMELINE_ICON[stage], { size: 16 })}</span><span class="mt-1.5 text-xs font-medium ${reached ? 'text-heading' : 'text-muted'}">${t('projectStatus.' + stage)}</span></div>${line}</li>`;
        })
        .join('') +
      `</ol>`
    );
  }

  // co2Stat(kg) — environmental impact block.
  function co2Stat(kg) {
    const trees = Math.round(kg / 21.77);
    return (
      `<div class="flex items-center gap-4 rounded-2xl bg-success-50 p-4 dark:bg-success-500/10">` +
      `<span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-success-500/15 text-success-600 dark:text-success-500">${icon('leaf', { size: 24 })}</span>` +
      `<div><p class="text-sm text-muted">${t('monitoring.co2Avoided')}</p><p class="text-xl font-bold text-heading">${fmtCo2(kg)}</p><p class="text-xs text-muted">${t('monitoring.treesEquiv', { n: trees })}</p></div></div>`
    );
  }

  // salesFunnel(steps) — horizontal funnel bars.
  function salesFunnel(steps) {
    const max = Math.max(1, ...steps.map((s) => s.count));
    const first = steps[0] && steps[0].count ? steps[0].count : 1;
    return (
      `<div class="space-y-3">` +
      steps
        .map((step) => {
          const stage = global.Data.getLeadStage(step.status);
          const widthPct = Math.max(8, (step.count / max) * 100);
          const convPct = Math.round((step.count / first) * 100);
          return `<div><div class="mb-1 flex items-center justify-between text-sm"><span class="font-medium text-heading">${t('leadStatus.' + step.status)}</span><span class="tabular-nums text-muted">${step.count} · ${convPct}%</span></div><div class="h-7 w-full overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-800"><div class="flex h-full items-center justify-end rounded-lg px-2 text-xs font-semibold text-white transition-all" style="width:${widthPct}%;background-color:${stage.color}">${step.count}</div></div></div>`;
        })
        .join('') +
      `</div>`
    );
  }

  // ---- Apex chart helpers (require ApexCharts CDN) -------------------------
  function chartTheme() {
    const dark = UIState.get().darkMode;
    return {
      baseText: dark ? '#98a2b3' : '#667085',
      grid: dark ? '#1f2937' : '#e4e7ec',
      dark,
      common: {
        chart: { fontFamily: 'Outfit, sans-serif', toolbar: { show: false }, foreColor: dark ? '#98a2b3' : '#667085' },
        grid: { borderColor: dark ? '#1f2937' : '#e4e7ec', strokeDashArray: 3 },
        dataLabels: { enabled: false },
        tooltip: { theme: dark ? 'dark' : 'light' },
      },
    };
  }

  // generationChart(el, data, opts) — area chart of kWh. opts: { daily, color, height }
  function generationChart(el, data, opts) {
    if (typeof ApexCharts === 'undefined' || !el) return null;
    opts = opts || {};
    const th = chartTheme();
    const categories = data.map((d) => (opts.daily ? F.formatDayMonth(d.date, lang()) : fmtMonth(d.date)));
    const c = new ApexCharts(
      el,
      Object.assign({}, th.common, {
        chart: Object.assign({}, th.common.chart, { type: 'area', height: opts.height || 300 }),
        colors: [opts.color || '#465fff'],
        series: [{ name: t('monitoring.generation'), data: data.map((d) => Math.round(d.value)) }],
        fill: { type: 'gradient', gradient: { opacityFrom: 0.4, opacityTo: 0.02, shadeIntensity: 1, stops: [0, 95] } },
        stroke: { curve: 'smooth', width: 2 },
        xaxis: { categories, tickAmount: opts.daily ? 6 : undefined },
        yaxis: { labels: { formatter: (v) => `${Math.round(v)}` } },
        tooltip: Object.assign({}, th.common.tooltip, { y: { formatter: (v) => fmtKwh(v) } }),
      })
    );
    c.render();
    return c;
  }

  // performanceGauge(el, value) — radial gauge.
  function performanceGauge(el, value, label) {
    if (typeof ApexCharts === 'undefined' || !el) return null;
    const th = chartTheme();
    const color = value >= 92 ? '#12b76a' : value >= 80 ? '#f79009' : '#f04438';
    const c = new ApexCharts(
      el,
      Object.assign({}, th.common, {
        chart: Object.assign({}, th.common.chart, { type: 'radialBar', height: 240 }),
        colors: [color],
        series: [Math.round(value * 10) / 10],
        plotOptions: {
          radialBar: {
            hollow: { size: '62%' },
            track: { background: 'rgba(102,112,133,0.15)' },
            dataLabels: {
              name: { offsetY: 22, fontSize: '13px' },
              value: { offsetY: -12, fontSize: '28px', fontWeight: 700, formatter: (v) => `${Math.round(Number(v) * 10) / 10}%` },
            },
          },
        },
        stroke: { lineCap: 'round' },
        labels: [label || t('monitoring.performance')],
      })
    );
    c.render();
    return c;
  }

  // ============================================================
  // Solar quick simulator (public hero + /simulador)
  // ============================================================
  function resultBox(ic, accent, label, value, hint) {
    const bg = {
      brand: 'bg-brand-50 text-brand-500 dark:bg-brand-500/15',
      success: 'bg-success-50 text-success-600 dark:bg-success-500/15',
      warning: 'bg-warning-50 text-warning-600 dark:bg-warning-500/15',
      info: 'bg-blue-light-50 text-blue-light-500 dark:bg-blue-light-500/15',
    }[accent];
    return (
      `<div class="rounded-2xl border border-themed p-4"><span class="flex h-9 w-9 items-center justify-center rounded-lg ${bg}">${icon(ic, { size: 18 })}</span>` +
      `<p class="mt-3 text-xs text-muted">${label}</p><p class="text-lg font-bold text-heading">${value}</p>${hint ? `<p class="text-xs text-muted">${hint}</p>` : ''}</div>`
    );
  }

  // solarSimulator(o) — { variant:'compact'|'full', showCta } returns markup for #so-sim-root.
  function solarSimulatorMarkup(o) {
    o = o || {};
    const variant = o.variant || 'full';
    const showCta = o.showCta !== false;
    const inputs = global.Sim.getInputs();
    const result = global.Sim.getResult();
    const ROOFS = global.Data.ROOFS;

    const cityRoof =
      variant === 'full'
        ? `<div class="grid gap-4 sm:grid-cols-2"><div><label class="mb-2 block text-sm font-medium text-heading" for="sim-city">${t('simulator.cityLabel')}</label><div class="relative"><span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">${icon('map-pin', { size: 16 })}</span><input id="sim-city" type="text" value="${(inputs.city || '').replace(/"/g, '&quot;')}" placeholder="${t('simulator.cityPlaceholder')}" class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent pl-9 pr-3 text-sm text-body"/></div></div><div><label class="mb-2 block text-sm font-medium text-heading" for="sim-roof">${t('simulator.roofLabel')}</label><select id="sim-roof" class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body">${ROOFS.map((r) => `<option value="${r}" ${r === inputs.roof ? 'selected' : ''}>${t('roof.' + r)}</option>`).join('')}</select></div></div>`
        : '';

    const ctaBtn = showCta
      ? `<a href="simulador.html" class="focus-ring flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gray-900 text-sm font-semibold text-white transition hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100">${t('simulator.becomeClient')} ${icon('arrow-right', { size: 18 })}</a>`
      : '';

    return (
      `<div class="grid gap-6 lg:grid-cols-2">` +
      `<div class="space-y-5"><div><label class="mb-2 flex items-center justify-between text-sm font-medium text-heading"><span>${t('simulator.billLabel')}</span><span id="sim-bill-value" class="font-bold text-brand-600 dark:text-brand-400">${fmt(inputs.bill)}</span></label>` +
      `<input id="sim-bill" type="range" min="120" max="3000" step="10" value="${inputs.bill}" class="w-full" aria-label="${t('simulator.billLabel')}"/>` +
      `<div class="mt-1 flex justify-between text-xs text-muted"><span>${fmt(120)}</span><span>${fmt(3000)}</span></div></div>` +
      cityRoof +
      `<div class="rounded-2xl border border-themed p-4"><div class="mb-3 flex items-center justify-between text-sm"><span class="font-medium text-heading">${t('simulator.projection')}</span><span class="text-muted">${t('simulator.over25y')}</span></div><div id="sim-chart"></div></div></div>` +
      `<div class="space-y-4"><div id="sim-results" class="grid grid-cols-2 gap-3">${simResultsInner(result)}</div>` +
      `<div id="sim-hero" class="rounded-2xl bg-brand-500 p-5 text-white">${simHeroInner(result)}</div>` +
      ctaBtn +
      `</div></div>`
    );
  }

  function simResultsInner(r) {
    return (
      resultBox('dollar', 'success', t('simulator.monthlySaving'), fmt(r.monthlySaving)) +
      resultBox('clock', 'brand', t('simulator.payback'), fmtPayback(r.paybackMonths)) +
      resultBox('solar-panel', 'warning', t('simulator.suggestedSize'), fmtKwp(r.kwp), t('simulator.panelsCount', { n: r.panels })) +
      resultBox('zap', 'info', t('simulator.generation'), fmtKwh(r.generation), t('simulator.perMonth'))
    );
  }
  function simHeroInner(r) {
    return (
      `<div class="flex items-center justify-between"><div><p class="text-sm text-white/80">${t('simulator.saving25y')}</p><p class="text-2xl font-bold">${fmt(r.saving25y)}</p></div><span class="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">${icon('trending-up', { size: 24 })}</span></div>` +
      `<p class="mt-2 flex items-center gap-1.5 text-sm text-white/80">${icon('leaf', { size: 15 })} ${t('simulator.co2PerYear', { kg: r.co2PerYear })}</p>`
    );
  }

  let simChart = null;
  function renderSimChart(variant) {
    if (typeof ApexCharts === 'undefined') return;
    const el = document.getElementById('sim-chart');
    if (!el) return;
    if (simChart) {
      simChart.destroy();
      simChart = null;
    }
    const r = global.Sim.getResult();
    const series = global.Query.paybackSeries(r);
    const th = chartTheme();
    const compact = variant === 'compact';
    simChart = new ApexCharts(
      el,
      Object.assign({}, th.common, {
        chart: Object.assign({}, th.common.chart, { type: 'area', height: compact ? 90 : 200, sparkline: { enabled: compact } }),
        colors: ['#12b76a'],
        series: [{ name: t('simulator.cumulativeSaving'), data: series.map((p) => Math.round(p.value)) }],
        fill: { type: 'gradient', gradient: { opacityFrom: 0.4, opacityTo: 0.02, stops: [0, 95] } },
        stroke: { curve: 'smooth', width: 2 },
        xaxis: { categories: series.map((p) => `${p.date}${t('simulator.yearsShort')}`), labels: { show: !compact } },
        yaxis: { labels: { show: !compact, formatter: (v) => fmtCompact(v) } },
        tooltip: Object.assign({}, th.common.tooltip, { y: { formatter: (v) => fmt(v) } }),
        annotations: { yaxis: [{ y: 0, borderColor: '#98a2b3', strokeDashArray: 4 }] },
      })
    );
    simChart.render();
  }

  // Mount simulator into #so-sim-root and wire interactions. Returns nothing.
  function mountSimulator(o) {
    o = o || {};
    const root = document.getElementById('so-sim-root');
    if (!root) return;
    const variant = o.variant || 'full';
    root.innerHTML = solarSimulatorMarkup(o);

    const refreshResults = () => {
      const r = global.Sim.getResult();
      const res = document.getElementById('sim-results');
      const hero = document.getElementById('sim-hero');
      const billVal = document.getElementById('sim-bill-value');
      if (res) res.innerHTML = simResultsInner(r);
      if (hero) hero.innerHTML = simHeroInner(r);
      if (billVal) billVal.textContent = fmt(global.Sim.getInputs().bill);
      renderSimChart(variant);
    };

    const billInput = document.getElementById('sim-bill');
    if (billInput) {
      billInput.addEventListener('input', (e) => {
        global.Sim.setBill(Number(e.target.value));
        refreshResults();
      });
    }
    const cityInput = document.getElementById('sim-city');
    if (cityInput) cityInput.addEventListener('input', (e) => global.Sim.setCity(e.target.value));
    const roofInput = document.getElementById('sim-roof');
    if (roofInput) roofInput.addEventListener('change', (e) => global.Sim.setRoof(e.target.value));

    renderSimChart(variant);
    global.__simVariant = variant;
  }

  // ============================================================
  // Public navbar / footer
  // ============================================================
  const PUBLIC_LINKS = [
    { href: 'simulador.html', key: 'nav.simulator' },
    { href: 'como-funciona.html', key: 'nav.howItWorks' },
    { href: 'sobre.html', key: 'nav.about' },
    { href: 'contato.html', key: 'nav.contact' },
  ];

  function renderPublicNavbar() {
    const dark = UIState.get().darkMode;
    const isAuth = Auth.isAuthenticated();
    const here = window.location.pathname.split('/').pop() || 'index.html';
    const links = PUBLIC_LINKS.map((l) => {
      const active = l.href === here;
      return `<a href="${l.href}" class="rounded-lg px-3 py-2 text-sm font-medium transition ${
        active ? 'text-brand-600 dark:text-brand-400' : 'text-body hover:text-heading'
      }">${t(l.key)}</a>`;
    }).join('');
    const mobileLinks = PUBLIC_LINKS.map(
      (l) => `<a href="${l.href}" class="rounded-lg px-3 py-2.5 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">${t(l.key)}</a>`
    ).join('');
    const cta = isAuth
      ? `<a href="app.html" class="hidden h-10 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">${t('nav.dashboard')}</a>`
      : `<a href="login.html" class="hidden h-10 items-center rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800 sm:flex">${t('nav.login')}</a><a href="simulador.html" class="hidden h-10 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">${t('nav.simulateFree')}</a>`;
    const mobileCta = isAuth
      ? `<a href="app.html" class="flex h-11 items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white">${t('nav.dashboard')}</a>`
      : `<a href="login.html" class="flex h-11 items-center justify-center rounded-lg border border-themed text-sm font-medium text-body">${t('nav.login')}</a><a href="simulador.html" class="flex h-11 items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white">${t('nav.simulateFree')}</a>`;

    return (
      `<div class="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">` +
      `<a href="index.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-theme-md">${icon('sun', { size: 18 })}</span><span class="text-lg font-bold text-heading">${t('brand')}</span></a>` +
      `<nav class="ml-6 hidden items-center gap-1 lg:flex">${links}</nav>` +
      `<div class="ml-auto flex items-center gap-1 sm:gap-2">` +
      `<button type="button" data-action="toggle-dark" aria-label="${t('common.theme')}" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">${icon(dark ? 'sun' : 'moon', { size: 18 })}</button>` +
      langDropdown('so-lang') +
      cta +
      `<button type="button" data-action="toggle-mobile-menu" class="flex h-10 w-10 items-center justify-center rounded-lg text-body lg:hidden" aria-label="Menu">${icon('menu', { size: 22 })}</button>` +
      `</div></div>` +
      `<div id="so-mobile-menu" class="surface-card border-t border-themed lg:hidden hidden"><nav class="flex flex-col gap-1 px-4 py-4 sm:px-6">${mobileLinks}<div class="mt-2 flex flex-col gap-2 border-t border-themed pt-3">${mobileCta}</div></nav></div>`
    );
  }

  function renderPublicFooter() {
    const year = new Date().getFullYear();
    const links = [
      ['nav.simulator', 'simulador.html'],
      ['nav.howItWorks', 'como-funciona.html'],
      ['nav.about', 'sobre.html'],
      ['nav.contact', 'contato.html'],
      ['landing.footer.privacy', '#'],
    ]
      .map((l) => `<a href="${l[1]}" class="text-muted transition hover:text-brand-600">${t(l[0])}</a>`)
      .join('');
    const social = ['github', 'slack', 'globe']
      .map(
        (ic) =>
          `<a href="#" aria-label="${ic}" class="flex h-9 w-9 items-center justify-center rounded-full border border-themed text-muted transition hover:text-brand-500">${icon(ic, { size: 16 })}</a>`
      )
      .join('');
    return (
      `<div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">` +
      `<div class="flex flex-col items-start justify-between gap-8 lg:flex-row">` +
      `<div class="max-w-sm"><a href="index.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">${icon('sun', { size: 18 })}</span><span class="text-lg font-bold text-heading">${t('brand')}</span></a><p class="mt-4 text-sm text-muted">${t('landing.footer.tagline')}</p><p class="mt-4 text-xs text-muted">${t('landing.footer.legal')}</p></div>` +
      `<div class="flex flex-wrap gap-x-10 gap-y-2 text-sm">${links}</div></div>` +
      `<div class="mt-10 flex flex-col items-center justify-between gap-4 border-t border-themed pt-6 sm:flex-row"><p class="text-xs text-muted">© ${year} ${t('brand')}. ${t('landing.footer.rights')}</p><div class="flex items-center gap-3">${social}</div></div>` +
      `</div>`
    );
  }

  // ============================================================
  // App sidebar / topbar / footer
  // ============================================================
  const APP_SECTIONS = [
    { titleKey: 'appNav.overview', items: [{ href: 'app.html', labelKey: 'appNav.dashboard', icon: 'dashboard' }] },
    {
      titleKey: 'appNav.commercial',
      items: [
        { href: 'app-leads.html', labelKey: 'appNav.leads', icon: 'users' },
        { href: 'app-propostas.html', labelKey: 'appNav.proposals', icon: 'file-text' },
        { href: 'app-clientes.html', labelKey: 'appNav.clients', icon: 'user' },
      ],
    },
    {
      titleKey: 'appNav.operations',
      items: [
        { href: 'app-projetos.html', labelKey: 'appNav.projects', icon: 'solar-panel' },
        { href: 'app-monitoramento.html', labelKey: 'appNav.monitoring', icon: 'gauge' },
      ],
    },
    { titleKey: 'appNav.preferences', items: [{ href: 'app-configuracoes.html', labelKey: 'appNav.settings', icon: 'settings' }] },
  ];

  function renderSidebar() {
    const collapsed = UIState.get().sidebarCollapsed;
    const here = window.location.pathname.split('/').pop() || 'app.html';
    const navCls = (active) =>
      `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${collapsed ? 'justify-center' : ''} ${
        active ? 'is-sidebar-active' : 'is-sidebar-inactive'
      }`;

    const sections = APP_SECTIONS.map(
      (section) =>
        `<nav>${
          collapsed ? '' : `<h3 class="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider">${t(section.titleKey)}</h3>`
        }<ul class="flex flex-col gap-1">${section.items
          .map((item) => {
            const active = item.href === here;
            return `<li><a href="${item.href}" class="${navCls(active)}" ${collapsed ? `title="${t(item.labelKey)}"` : ''}>${icon(item.icon, { size: 20 })}${collapsed ? '' : `<span class="flex-1">${t(item.labelKey)}</span>`}</a></li>`;
          })
          .join('')}</ul></nav>`
    ).join('');

    return (
      `<div class="flex items-center pt-7 pb-6 ${collapsed ? 'justify-center' : 'justify-between'}">` +
      `<a href="app.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-white shadow-theme-sm">${icon('sun', { size: 18 })}</span>${collapsed ? '' : `<span data-brand-text class="text-lg font-semibold">${t('brand')}</span>`}</a>` +
      (collapsed
        ? ''
        : `<button type="button" data-action="toggle-sidebar" class="is-sidebar-inactive hidden h-8 w-8 items-center justify-center rounded-lg border border-themed lg:flex" title="${t('appNav.collapse')}">${icon('chevron-right', { size: 14, className: 'rotate-180' })}</button>`) +
      `</div>` +
      `<div class="flex flex-col gap-5 overflow-y-auto no-scrollbar pb-4">${sections}</div>` +
      `<div class="mt-auto space-y-3 border-t border-themed py-4">` +
      (collapsed
        ? ''
        : `<div class="rounded-xl bg-brand-50 p-4 dark:bg-brand-500/10"><p class="text-xs font-medium text-muted">${t('appNav.proTitle')}</p><p class="mt-0.5 text-sm font-semibold text-heading">${t('appNav.proDesc')}</p><a href="app-monitoramento.html" class="mt-3 flex h-9 w-full items-center justify-center rounded-lg bg-brand-500 text-xs font-medium text-white transition hover:bg-brand-600">${t('appNav.viewMonitoring')}</a></div>`) +
      `<button type="button" data-action="logout" class="${navCls(false)} w-full" ${collapsed ? `title="${t('appNav.logout')}"` : ''}>${icon('logout', { size: 20 })}${collapsed ? '' : `<span>${t('appNav.logout')}</span>`}</button>` +
      `</div>`
    );
  }

  const NOTIFICATIONS = [
    { id: 1, key: 'newLead', name: 'Marina Almeida', time: 'Há 12 min', read: false },
    { id: 2, key: 'accepted', name: 'Rafael Costa', time: 'Há 48 min', read: false },
    { id: 3, key: 'install', name: 'Beatriz Oliveira', time: 'Há 2 horas', read: false },
  ];

  function renderTopbar() {
    const dark = UIState.get().darkMode;
    const user = Auth.getUser();
    const notifs = NOTIFICATIONS.map(
      (n) =>
        `<li class="flex gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800"><span class="mt-1 flex h-2 w-2 shrink-0 rounded-full ${
          n.read ? 'bg-gray-300' : 'bg-brand-500'
        }"></span><div class="flex-1"><p class="text-sm font-medium text-heading">${t('notifications.' + n.key, { name: n.name })}</p><p class="text-xs text-muted">${n.time}</p></div></li>`
    ).join('');
    const initials = user ? user.name.split(' ').slice(0, 2).map((w) => (w[0] || '').toUpperCase()).join('') : '?';

    return (
      `<div class="flex flex-grow items-center justify-between gap-4 px-4 py-3 md:px-6 2xl:px-10">` +
      `<div class="flex items-center gap-3">` +
      `<button type="button" data-action="toggle-sidebar-responsive" class="flex h-10 w-10 items-center justify-center rounded-lg border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="Toggle sidebar">${icon('menu', { size: 20 })}</button>` +
      `<div class="hidden md:block"><div class="relative"><span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">${icon('search', { size: 18 })}</span><input type="text" placeholder="${t('appNav.searchPlaceholder')}" class="h-10 w-[260px] rounded-lg border border-themed bg-gray-50 pl-10 pr-12 text-sm text-body outline-none focus:border-brand-300 focus-ring dark:bg-gray-900 xl:w-[360px]"/><kbd class="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-themed bg-white px-1.5 py-0.5 text-xs text-muted dark:bg-gray-900">⌘ K</kbd></div></div>` +
      `</div>` +
      `<div class="flex items-center gap-2">` +
      langDropdown('so-app-lang') +
      `<button type="button" data-action="toggle-dark" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="${t('common.theme')}">${icon(dark ? 'sun' : 'moon', { size: 18 })}</button>` +
      `<div class="relative" id="so-notif"><button type="button" data-action="toggle-menu" data-menu="#so-notif-menu" class="relative flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="${t('appNav.notifications')}">${icon('bell', { size: 18 })}<span class="absolute top-1.5 right-1.5 flex h-2 w-2"><span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-error-400 opacity-75"></span><span class="relative inline-flex h-2 w-2 rounded-full bg-error-500"></span></span></button><div id="so-notif-menu" class="surface-card absolute right-0 mt-3 w-80 rounded-xl border shadow-theme-lg hidden z-50"><div class="flex items-center justify-between border-b border-themed px-4 py-3"><p class="text-sm font-semibold text-heading">${t('appNav.notifications')}</p></div><ul class="max-h-72 divide-themed overflow-y-auto">${notifs}</ul></div></div>` +
      `<div class="relative" id="so-profile"><button type="button" data-action="toggle-menu" data-menu="#so-profile-menu" class="ml-1 flex items-center gap-3"><span class="hidden text-right lg:block"><span class="block text-sm font-medium text-heading">${
        (user && user.name) || 'Convidado'
      }</span><span class="block text-xs text-muted">${(user && user.role) || '—'}</span></span><span class="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 font-semibold text-white">${initials}</span>${icon('chevron-down', { size: 16, className: 'text-muted' })}</button><div id="so-profile-menu" class="surface-card absolute right-0 mt-3 w-56 rounded-xl border shadow-theme-lg hidden z-50"><div class="border-b border-themed px-4 py-3"><p class="text-sm font-medium text-heading">${
        (user && user.name) || 'Convidado'
      }</p><p class="text-xs text-muted">${(user && user.email) || ''}</p></div><ul class="py-1"><li><a href="app-configuracoes.html" class="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800">${icon('settings', { size: 16 })} ${t('appNav.settings')}</a></li></ul><div class="border-t border-themed py-1"><button type="button" data-action="logout" class="flex w-full items-center gap-2 px-4 py-2 text-sm text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10">${icon('logout', { size: 16 })} ${t('appNav.logout')}</button></div></div></div>` +
      `</div></div>`
    );
  }

  function renderAppFooter() {
    const year = new Date().getFullYear();
    return (
      `<div class="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center"><p class="text-xs text-muted">© ${year} ${t('brand')}. ${t('landing.footer.rights')}</p><div class="flex items-center gap-4 text-xs text-muted"><a href="#" class="hover:text-brand-500">${t('landing.footer.docs')}</a><a href="#" class="hover:text-brand-500">${t('landing.footer.help')}</a></div></div>`
    );
  }

  // ============================================================
  // Cookie banner + toasts
  // ============================================================
  function renderCookieBanner() {
    const ui = UIState.get();
    if (!ui.showCookieBanner) return '';
    return (
      `<div class="surface-card fixed bottom-4 left-1/2 z-[90] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-2xl border p-5 shadow-theme-xl">` +
      `<div class="flex gap-3"><span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">${icon('cookie', { size: 20 })}</span>` +
      `<div class="flex-1"><p class="text-sm font-semibold text-heading">${t('cookie.title')}</p><p class="mt-1 text-xs text-muted">${t('cookie.desc')} <a href="#" class="text-brand-500 hover:underline">${t('cookie.policy')}</a></p>` +
      `<div class="mt-3 flex gap-2"><button type="button" data-action="accept-cookies" class="h-9 rounded-lg bg-brand-500 px-4 text-xs font-medium text-white hover:bg-brand-600">${t('cookie.accept')}</button><button type="button" data-action="decline-cookies" class="h-9 rounded-lg border border-themed px-4 text-xs font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">${t('cookie.decline')}</button></div></div></div></div>`
    );
  }
  function updateCookieBanner() {
    const el = document.getElementById('so-cookie');
    if (el) el.innerHTML = renderCookieBanner();
  }

  const TOAST_STYLES = {
    success: { border: 'border-success-200 dark:border-success-500/30', icon: 'check-circle', color: 'text-success-500' },
    error: { border: 'border-error-200 dark:border-error-500/30', icon: 'x', color: 'text-error-500' },
    warning: { border: 'border-warning-200 dark:border-warning-500/30', icon: 'bell', color: 'text-warning-500' },
    info: { border: 'border-blue-light-200 dark:border-blue-light-500/30', icon: 'bell', color: 'text-blue-light-500' },
  };
  function notify(message, type, duration) {
    type = type || 'info';
    duration = duration || 4000;
    const s = TOAST_STYLES[type] || TOAST_STYLES.info;
    const stack = document.getElementById('so-toast-stack');
    if (!stack) {
      console.log('[notify]', message);
      return;
    }
    const el = document.createElement('div');
    el.className = 'pointer-events-auto flex w-80 items-start gap-3 rounded-lg border bg-white p-4 shadow-theme-md dark:bg-gray-dark ' + s.border;
    el.innerHTML =
      '<span class="' + s.color + '">' + icon(s.icon, { size: 20 }) + '</span>' +
      '<div class="flex-1"><p class="text-sm font-medium text-heading">' + message + '</p></div>' +
      '<button type="button" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">' + icon('x', { size: 16 }) + '</button>';
    el.querySelector('button').addEventListener('click', () => el.remove());
    stack.appendChild(el);
    setTimeout(() => el.remove(), duration);
  }

  // ============================================================
  // DOM update helpers
  // ============================================================
  function updateNavbar() {
    const el = document.getElementById('so-navbar');
    if (el) el.innerHTML = renderPublicNavbar();
  }
  function updateFooter() {
    const el = document.getElementById('so-footer');
    if (el) el.innerHTML = renderPublicFooter();
  }
  function updateSidebar() {
    const el = document.getElementById('so-sidebar');
    if (!el) return;
    el.style.width = UIState.get().sidebarCollapsed ? '90px' : '280px';
    el.innerHTML = renderSidebar();
  }
  function updateTopbar() {
    const el = document.getElementById('so-topbar');
    if (el) el.innerHTML = renderTopbar();
  }
  function updateAppFooter() {
    const el = document.getElementById('so-app-footer');
    if (el) el.innerHTML = renderAppFooter();
  }
  function updateSidebarMobile() {
    const el = document.getElementById('so-sidebar');
    const overlay = document.getElementById('so-sidebar-overlay');
    if (!el) return;
    const open = UIState.get().sidebarMobileOpen;
    el.classList.toggle('translate-x-0', open);
    el.classList.toggle('-translate-x-full', !open);
    if (overlay) overlay.classList.toggle('hidden', !open);
  }

  // ============================================================
  // Event delegation
  // ============================================================
  function closeAllMenus(except) {
    document.querySelectorAll('[id$="-menu"]').forEach((m) => {
      if (m !== except) m.classList.add('hidden');
    });
  }

  function handleClick(e) {
    const trigger = e.target.closest(
      '[data-action], [data-tab], [data-modal-close], [data-drawer-close], [data-page-prev], [data-page-next]'
    );
    if (!trigger || ((trigger.getAttribute('data-action') || '').indexOf('toggle-menu') === -1 && trigger.getAttribute('data-action') !== 'toggle-lang')) {
      closeAllMenus();
    }
    if (!trigger) return;

    if (trigger.hasAttribute('data-tab')) {
      const wrap = trigger.closest('[data-tabs]');
      if (wrap && typeof global.onTabChange === 'function') {
        global.onTabChange(Number(trigger.getAttribute('data-tab')), wrap);
      }
      return;
    }
    if (trigger.hasAttribute('data-modal-close')) {
      closeModal(trigger.closest('[data-modal]'));
      return;
    }
    if (trigger.hasAttribute('data-drawer-close')) {
      closeDrawer(trigger.closest('[data-drawer]'));
      return;
    }
    if (trigger.hasAttribute('data-page-prev') || trigger.hasAttribute('data-page-next')) {
      if (typeof global.onPageChange === 'function') global.onPageChange(trigger.hasAttribute('data-page-next') ? 1 : -1);
      return;
    }

    const action = trigger.getAttribute('data-action');
    switch (action) {
      case 'toggle-dark':
        UIState.toggleDarkMode();
        if (SHELL === 'public') updateNavbar();
        else if (SHELL === 'app') updateTopbar();
        if (typeof global.onThemeChange === 'function') setTimeout(global.onThemeChange, 50);
        break;
      case 'toggle-lang':
      case 'toggle-menu': {
        e.stopPropagation();
        const sel = trigger.getAttribute('data-menu');
        const menu = sel && document.querySelector(sel);
        closeAllMenus(menu);
        if (menu) menu.classList.toggle('hidden');
        break;
      }
      case 'set-lang':
        e.stopPropagation();
        closeAllMenus();
        if (global.I18n) global.I18n.setLang(trigger.getAttribute('data-lang'));
        break;
      case 'toggle-mobile-menu':
        document.getElementById('so-mobile-menu') && document.getElementById('so-mobile-menu').classList.toggle('hidden');
        break;
      case 'toggle-sidebar':
        UIState.toggleSidebar();
        updateSidebar();
        break;
      case 'toggle-sidebar-responsive':
        if (window.innerWidth < 1024) UIState.toggleSidebarMobile();
        else {
          UIState.toggleSidebar();
          updateSidebar();
        }
        break;
      case 'close-sidebar-mobile':
        UIState.toggleSidebarMobile(false);
        break;
      case 'logout':
        Auth.logout();
        window.location.href = 'login.html';
        break;
      case 'accept-cookies':
        UIState.acceptCookies();
        updateCookieBanner();
        break;
      case 'decline-cookies':
        UIState.declineCookies();
        updateCookieBanner();
        break;
      case 'open-cookie-banner':
        UIState.openCookieBanner();
        updateCookieBanner();
        break;
    }
  }

  // ============================================================
  // Shell builders + init
  // ============================================================
  function buildPublicShell(inner) {
    return (
      `<div class="flex min-h-screen flex-col" style="background-color:var(--tx-body-bg)">` +
      `<header id="so-navbar" class="surface-header sticky top-0 z-40 border-b border-themed backdrop-blur"></header>` +
      `<main id="so-main" class="flex-1">${inner}</main>` +
      `<footer id="so-footer" class="border-t border-themed surface-card"></footer>` +
      `<div id="so-cookie"></div>` +
      `<div id="so-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>` +
      `</div>`
    );
  }

  function buildAppShell(inner) {
    return (
      `<div class="flex h-screen overflow-hidden" style="background-color:var(--tx-body-bg)">` +
      `<aside id="so-sidebar" class="surface-sidebar fixed left-0 top-0 z-50 flex h-screen flex-col overflow-y-hidden border-r px-4 transition-transform duration-300 -translate-x-full lg:static lg:translate-x-0" style="width:280px"></aside>` +
      `<div id="so-sidebar-overlay" class="fixed inset-0 z-40 bg-gray-900/50 lg:hidden hidden" data-action="close-sidebar-mobile"></div>` +
      `<div class="relative flex flex-1 flex-col overflow-x-hidden overflow-y-auto">` +
      `<header id="so-topbar" class="surface-header sticky top-0 z-30 flex w-full border-b"></header>` +
      `<main class="flex-1"><div class="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">${inner}</div></main>` +
      `<footer id="so-app-footer" class="surface-header border-t px-4 py-4 md:px-6 2xl:px-10"></footer>` +
      `</div>` +
      `<div id="so-cookie"></div>` +
      `<div id="so-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>` +
      `</div>`
    );
  }

  function buildBlankShell(inner) {
    return inner + `<div id="so-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>`;
  }

  function init() {
    const app = document.getElementById('app');
    if (!app) return;

    if (SHELL === 'app' || document.body.getAttribute('data-guard') === 'true') {
      if (!Auth.requireAuth()) return;
    }

    const inner = app.innerHTML;
    if (SHELL === 'app') app.outerHTML = buildAppShell(inner);
    else if (SHELL === 'blank') app.outerHTML = buildBlankShell(inner);
    else app.outerHTML = buildPublicShell(inner);

    global.UIToast = notify;
    global.notify = notify;

    const renderChrome = () => {
      if (SHELL === 'public') {
        updateNavbar();
        updateFooter();
        updateCookieBanner();
      } else if (SHELL === 'app') {
        updateSidebar();
        updateTopbar();
        updateAppFooter();
        updateSidebarMobile();
        updateCookieBanner();
      }
    };
    renderChrome();

    document.addEventListener('i18n:changed', () => {
      renderChrome();
      if (typeof global.renderPage === 'function') global.renderPage();
    });

    UIState.subscribe(() => {
      if (SHELL === 'app') updateSidebarMobile();
    });

    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllMenus();
        document.querySelectorAll('[data-modal]:not(.hidden)').forEach((m) => m.classList.add('hidden'));
        document.querySelectorAll('[data-drawer]:not(.hidden)').forEach((m) => m.classList.add('hidden'));
        if (UIState.get().sidebarMobileOpen) UIState.toggleSidebarMobile(false);
      }
    });

    if (global.I18n) global.I18n.whenReady(() => typeof global.renderPage === 'function' && global.renderPage());
    else if (typeof global.renderPage === 'function') global.renderPage();
  }

  global.UI = {
    t,
    lang,
    fmt,
    fmtCompact,
    fmtKwh,
    fmtKwp,
    fmtPercent,
    fmtCo2,
    fmtPayback,
    fmtDate,
    fmtMonth,
    icon,
    notify,
    badge,
    statusPill,
    kpiCard,
    emptyState,
    breadcrumb,
    pageHeader,
    dataTable,
    pagination,
    filterBar,
    tabs,
    modal,
    openModal,
    closeModal,
    drawer,
    openDrawer,
    closeDrawer,
    chartTheme,
    leadRow,
    proposalCard,
    projectRow,
    projectTimeline,
    co2Stat,
    salesFunnel,
    generationChart,
    performanceGauge,
    mountSimulator,
    renderSimChart,
  };
  global.Layout = { init, updateSidebar, updateTopbar, updateNavbar, updateFooter };

  if (document.getElementById('app')) init();
  else document.addEventListener('DOMContentLoaded', init);
})(window);
