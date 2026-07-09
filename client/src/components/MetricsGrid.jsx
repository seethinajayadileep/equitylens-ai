function fmt(val, prefix = '', suffix = '') {
  if (val == null || val === '' || val === 'None' || val === '0' || val === 0) return null;
  const n = parseFloat(val);
  if (!isNaN(n)) {
    if (Math.abs(n) >= 1e12) return `${prefix}${(n / 1e12).toFixed(2)}T${suffix}`;
    if (Math.abs(n) >= 1e9)  return `${prefix}${(n / 1e9).toFixed(2)}B${suffix}`;
    if (Math.abs(n) >= 1e6)  return `${prefix}${(n / 1e6).toFixed(2)}M${suffix}`;
    return `${prefix}${n.toFixed(2)}${suffix}`;
  }
  return `${prefix}${val}${suffix}`;
}

function fmtPct(val) {
  if (val == null || val === '' || val === 'None') return null;
  const n = parseFloat(val);
  if (!isNaN(n)) return `${(n * 100).toFixed(1)}%`;
  return String(val);
}

export default function MetricsGrid({ rawData }) {
  const { overview = {}, quote = {} } = rawData || {};

  const changePos = quote?.changePercent > 0;
  const changeNeg = quote?.changePercent < 0;

  const tiles = [
    {
      label: 'Market Cap',
      value: fmt(overview?.marketCap, '$'),
      sub: overview?.exchange,
    },
    {
      label: 'P/E Ratio',
      value: fmt(overview?.peRatio),
      sub: 'Trailing 12 months',
    },
    {
      label: 'EPS (TTM)',
      value: fmt(overview?.eps, '$'),
      sub: 'Diluted',
    },
    {
      label: 'Revenue (TTM)',
      value: fmt(overview?.revenue, '$'),
      sub: 'Annual',
    },
    {
      label: 'Profit Margin',
      value: fmtPct(overview?.profitMargin),
      sub: 'Net margin',
      positive: parseFloat(overview?.profitMargin) > 0.15,
      negative: parseFloat(overview?.profitMargin) < 0,
    },
    {
      label: 'Return on Equity',
      value: fmtPct(overview?.returnOnEquity),
      sub: 'ROE',
      positive: parseFloat(overview?.returnOnEquity) > 0.15,
      negative: parseFloat(overview?.returnOnEquity) < 0,
    },
    {
      label: '52-Week High',
      value: overview?.week52High ? `$${overview.week52High}` : null,
      sub: '12-month peak',
    },
    {
      label: '52-Week Low',
      value: overview?.week52Low ? `$${overview.week52Low}` : null,
      sub: '12-month trough',
    },
    {
      label: 'Beta',
      value: fmt(overview?.beta),
      sub: 'Market correlation',
      positive: parseFloat(overview?.beta) < 1,
      negative: parseFloat(overview?.beta) > 2,
    },
    {
      label: 'Analyst Target',
      value: overview?.analystTargetPrice ? `$${overview.analystTargetPrice}` : null,
      sub: 'Consensus price target',
    },
  ].filter(t => t.value);

  if (tiles.length === 0) return null;

  return (
    <div className="metrics-strip">
      {tiles.map((t, i) => (
        <div key={i} className="metric-item">
          <div className="metric-label">{t.label}</div>
          <div className={`metric-value${t.positive ? ' positive' : t.negative ? ' negative' : ''}`}>
            {t.value}
          </div>
          {t.sub && <div className="metric-sub">{t.sub}</div>}
        </div>
      ))}
    </div>
  );
}
