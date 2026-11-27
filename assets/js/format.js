/* ===== Money / energy / date formatting helpers — mirrors React lib/format.ts =====
   Solar vertical: all money is BRL (separators follow UI language). Energy in
   kWh, power in kWp, CO2 in kg/t. Exposes global.Format. */
(function (global) {
  const LOCALE_MAP = { 'pt-BR': 'pt-BR', en: 'en-US', es: 'es-ES' };
  function localeOf(lang) {
    return LOCALE_MAP[lang] || 'pt-BR';
  }

  function formatCurrency(value, lang) {
    return new Intl.NumberFormat(localeOf(lang), {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  }

  // Compact money for chart axes / KPIs, e.g. R$ 18,4 mil.
  function formatCompactCurrency(value, lang) {
    return new Intl.NumberFormat(localeOf(lang), {
      style: 'currency',
      currency: 'BRL',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(value);
  }

  // Energy in kWh, e.g. 1.234 kWh.
  function formatKwh(value, lang, digits) {
    digits = digits || 0;
    const n = new Intl.NumberFormat(localeOf(lang), {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
    return `${n} kWh`;
  }

  // Power in kWp, e.g. 8,4 kWp.
  function formatKwp(value, lang) {
    const n = new Intl.NumberFormat(localeOf(lang), {
      minimumFractionDigits: 1,
      maximumFractionDigits: 2,
    }).format(value);
    return `${n} kWp`;
  }

  // Plain percent, e.g. 92,4%.
  function formatPercent(value, lang, digits) {
    digits = digits == null ? 1 : digits;
    const n = new Intl.NumberFormat(localeOf(lang), {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
    return `${n}%`;
  }

  // Signed percent with arrow sign, e.g. +2.4% / −1.1%.
  function formatSignedPercent(value, lang) {
    const sign = value > 0 ? '+' : value < 0 ? '−' : '';
    return `${sign}${formatPercent(Math.abs(value), lang)}`;
  }

  // CO2 mass: kg under a tonne, otherwise t.
  function formatCo2(kg, lang) {
    const locale = localeOf(lang);
    if (kg >= 1000) {
      const tt = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(kg / 1000);
      return `${tt} t`;
    }
    const n = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(kg);
    return `${n} kg`;
  }

  // Payback in months rendered as "Xa Ym" / locale variant.
  function formatPayback(months, lang) {
    const years = Math.floor(months / 12);
    const rest = Math.round(months % 12);
    const yLabel = lang === 'en' ? 'y' : 'a';
    const mLabel = lang === 'en' ? 'mo' : 'm';
    if (years <= 0) return `${rest}${mLabel}`;
    if (rest === 0) return `${years}${yLabel}`;
    return `${years}${yLabel} ${rest}${mLabel}`;
  }

  // Locale-aware medium date.
  function formatDate(iso, lang) {
    return new Intl.DateTimeFormat(localeOf(lang), { dateStyle: 'medium' }).format(new Date(iso));
  }

  // Short month + year label, e.g. "mai/26".
  function formatMonth(iso, lang) {
    return new Intl.DateTimeFormat(localeOf(lang), { month: 'short', year: '2-digit' }).format(new Date(iso));
  }

  function formatDayMonth(iso, lang) {
    return new Intl.DateTimeFormat(localeOf(lang), { day: '2-digit', month: 'short' }).format(new Date(iso));
  }

  function deltaColor(value) {
    if (value > 0) return 'text-success-600 dark:text-success-500';
    if (value < 0) return 'text-error-600 dark:text-error-500';
    return 'text-muted';
  }

  global.Format = {
    formatCurrency,
    formatCompactCurrency,
    formatKwh,
    formatKwp,
    formatPercent,
    formatSignedPercent,
    formatCo2,
    formatPayback,
    formatDate,
    formatMonth,
    formatDayMonth,
    deltaColor,
  };
})(window);
