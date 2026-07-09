function ScoreRing({ score, verdict }) {
  const radius = 46;
  const circ   = 2 * Math.PI * radius;
  const dash   = (score / 100) * circ;
  const color  = verdict === 'INVEST' ? '#15803D' : verdict === 'PASS' ? '#B91C1C' : '#B45309';

  return (
    <div className="score-ring-wrap">
      <svg width="110" height="110" viewBox="0 0 110 110">
        <circle cx="55" cy="55" r={radius} fill="none" stroke="#F3F4F6" strokeWidth="8" />
        <circle
          cx="55" cy="55" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          style={{ transition: 'stroke-dasharray 1.2s cubic-bezier(0.4,0,0.2,1)' }}
        />
      </svg>
      <div className="score-ring-center">
        <div className="score-ring-number" style={{ color }}>{score}</div>
        <div className="score-ring-of">/100</div>
      </div>
    </div>
  );
}

export default function VerdictBanner({ verdict, company, ticker }) {
  if (!verdict) return null;

  const {
    verdict: v,
    overallScore,
    conviction,
    timeHorizon,
    topReasons,
    topRisks,
    executiveSummary,
    committeeDivision,
    priceTarget,
    analystScores,
  } = verdict;

  const cls  = v?.toLowerCase() || 'hold';
  const emoji = v === 'INVEST' ? '●' : v === 'PASS' ? '●' : '●';

  const avgScore = analystScores
    ? (Object.values(analystScores).reduce((a, b) => a + b, 0) / Object.values(analystScores).length).toFixed(1)
    : null;

  return (
    <div className="verdict-banner">
      {/* Header bar — verdict + score */}
      <div className={`verdict-header-bar ${cls}`}>
        <div className="verdict-left">
          <div className="verdict-eyebrow">
            {v === 'INVEST' ? '✓ ' : v === 'PASS' ? '✕ ' : '~ '}
            Investment Recommendation
          </div>
          <div className="verdict-word">{v}</div>
          <div className="verdict-company-text">
            <strong>{company}</strong>
            {ticker && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-muted)', marginLeft: 10 }}>
                ({ticker})
              </span>
            )}
          </div>
        </div>

        <div className="verdict-right">
          <div className="verdict-conviction-block">
            <div className={`conviction-badge ${cls}`}>
              {conviction} Conviction
            </div>
            <div className="verdict-horizon">{timeHorizon}</div>
          </div>
          <ScoreRing score={overallScore} verdict={v} />
        </div>
      </div>

      {/* Body — executive summary + reasons/risks */}
      <div className="verdict-body">
        {executiveSummary && (
          <p className="verdict-summary-text">{executiveSummary}</p>
        )}

        <div className="verdict-cols">
          {topReasons?.length > 0 && (
            <div>
              <p className="verdict-col-title">Investment Rationale</p>
              <div className="verdict-items">
                {topReasons.map((r, i) => (
                  <div key={i} className="verdict-item">
                    <span className="verdict-item-dot reason-dot" />
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {topRisks?.length > 0 && (
            <div>
              <p className="verdict-col-title">Key Risk Factors</p>
              <div className="verdict-items">
                {topRisks.map((r, i) => (
                  <div key={i} className="verdict-item">
                    <span className="verdict-item-dot risk-dot" />
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {committeeDivision && (
            <div>
              <p className="verdict-col-title">Committee Alignment</p>
              <div className="verdict-items">
                <div className="verdict-item">
                  <span className="verdict-item-dot info-dot" />
                  <span>{committeeDivision}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer — metadata */}
      <div className="verdict-footer">
        <div className="verdict-meta-chip">Conviction: <span>{conviction}</span></div>
        <div className="verdict-meta-chip">Horizon: <span>{timeHorizon}</span></div>
        {priceTarget && <div className="verdict-meta-chip">Price Target: <span>{priceTarget}</span></div>}
        {avgScore && <div className="verdict-meta-chip">Avg Analyst Score: <span>{avgScore}/10</span></div>}
        <div className="verdict-meta-chip">Score: <span>{overallScore}/100</span></div>

        <div className="verdict-model-badge">
          <span className="model-dot" />
          Synthesized by DeepSeek V4 Pro via Qwen Cloud
        </div>
      </div>
    </div>
  );
}
