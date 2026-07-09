export default function CompanyBanner({ company, ticker, rawData, verdict }) {
  const { overview = {}, quote = {} } = rawData || {};

  const price  = quote?.currentPrice;
  const change = quote?.changePercent;
  const sector = overview?.sector;
  const industry = overview?.industry;
  const exchange = overview?.exchange;

  const initials = (company || ticker || '??')
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase();

  const cls = verdict?.verdict?.toLowerCase() || '';
  const verdictLabel = verdict?.verdict;

  return (
    <section className="company-banner">
      <div className="container">
        <div className="company-banner-inner">
          {/* Left: Identity */}
          <div className="company-banner-left">
            <div className="company-logo-placeholder">{initials}</div>
            <div>
              <div className="company-name">{company}</div>
              <div className="company-ticker">
                {ticker && <span style={{ fontFamily: 'var(--font-mono)', marginRight: 10 }}>{ticker}</span>}
                {exchange && <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{exchange}</span>}
              </div>
            </div>
          </div>

          {/* Middle: Tags */}
          <div className="company-banner-tags">
            {sector && <span className="company-tag">{sector}</span>}
            {industry && <span className="company-tag" style={{ display: window.innerWidth > 640 ? 'inline' : 'none' }}>{industry}</span>}
            {verdictLabel && (
              <span className={`company-tag company-tag-red`} style={{
                color: verdictLabel === 'INVEST' ? 'var(--invest)' : verdictLabel === 'PASS' ? 'var(--pass)' : 'var(--hold)',
                background: verdictLabel === 'INVEST' ? 'var(--invest-bg)' : verdictLabel === 'PASS' ? 'var(--pass-bg)' : 'var(--hold-bg)',
                borderColor: verdictLabel === 'INVEST' ? 'var(--invest-border)' : verdictLabel === 'PASS' ? 'var(--pass-border)' : 'var(--hold-border)',
                fontWeight: 700,
              }}>
                {verdictLabel === 'INVEST' ? '✓ ' : verdictLabel === 'PASS' ? '✕ ' : '~ '}
                {verdictLabel}
              </span>
            )}
          </div>

          {/* Right: Price */}
          {price && (
            <div className="company-price-block">
              <div className="company-price-value">${Number(price).toFixed(2)}</div>
              {change != null && (
                <div className={`company-price-change ${change >= 0 ? 'price-up' : 'price-down'}`}>
                  {change >= 0 ? '▲' : '▼'} {Math.abs(change).toFixed(2)}% today
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
