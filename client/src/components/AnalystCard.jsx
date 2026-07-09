function ScoreCircle({ score }) {
  const cls = score >= 7 ? 'score-high' : score >= 4 ? 'score-mid' : 'score-low';
  return <div className={`score-circle ${cls}`}>{score ?? '—'}</div>;
}

function TagRow({ items, type = 'gray' }) {
  if (!items?.length) return null;
  return (
    <div className="tag-row">
      {items.slice(0, 4).map((item, i) => (
        <span key={i} className={`tag tag-${type}`}>{item}</span>
      ))}
    </div>
  );
}

function MetricTable({ metrics }) {
  if (!metrics || !Object.keys(metrics).length) return null;
  return (
    <div>
      {Object.entries(metrics).map(([key, value]) => (
        <div key={key} className="metric-row">
          <span className="metric-row-label">
            {key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}
          </span>
          <span className="metric-row-value">{value || 'N/A'}</span>
        </div>
      ))}
    </div>
  );
}

function BulletList({ items, type = 'reason' }) {
  if (!items?.length) return null;
  const dotClass = type === 'reason' ? 'reason-dot' : type === 'risk' ? 'risk-dot' : 'info-dot';
  return (
    <div className="verdict-items">
      {items.map((item, i) => (
        <div key={i} className="verdict-item">
          <span className={`verdict-item-dot ${dotClass}`} />
          <span>{typeof item === 'string' ? item : item.event || JSON.stringify(item)}</span>
        </div>
      ))}
    </div>
  );
}

// ── Type-specific card bodies ─────────────────────────────────────────────────

function FinancialBody({ data }) {
  return (
    <>
      <TagRow items={data.strengths} type="green" />
      <p className="analyst-summary">{data.summary}</p>
      {data.keyMetrics && (
        <>
          <p className="detail-label">Key Financial Metrics</p>
          <MetricTable metrics={data.keyMetrics} />
        </>
      )}
      {data.weaknesses?.length > 0 && (
        <>
          <div className="analyst-divider" />
          <p className="detail-label">Risks to Monitor</p>
          <TagRow items={data.weaknesses} type="red" />
        </>
      )}
    </>
  );
}

function MarketBody({ data }) {
  return (
    <>
      <div className="tag-row">
        {data.trend && <span className={`tag ${data.trend?.includes('Up') ? 'tag-green' : data.trend?.includes('Down') ? 'tag-red' : 'tag-gray'}`}>{data.trend}</span>}
        {data.momentum && <span className={`tag ${data.momentum === 'Bullish' ? 'tag-green' : data.momentum === 'Bearish' ? 'tag-red' : 'tag-gray'}`}>{data.momentum}</span>}
        {data.volatility && <span className="tag tag-amber">Volatility: {data.volatility}</span>}
      </div>
      <p className="analyst-summary">{data.summary}</p>
      {data.observations?.length > 0 && (
        <>
          <p className="detail-label">Market Observations</p>
          <BulletList items={data.observations} type="info" />
        </>
      )}
      {data.priceVsTarget && (
        <div className="highlight-box" style={{ marginTop: 12 }}>
          <p className="highlight-box-label">Analyst Consensus Target</p>
          <p className="highlight-box-text">{data.priceVsTarget}</p>
        </div>
      )}
    </>
  );
}

function NewsBody({ data }) {
  const sentClass = data.overallSentiment?.toLowerCase().includes('bull') ? 'green'
    : data.overallSentiment?.toLowerCase().includes('bear') ? 'red' : 'gray';

  return (
    <>
      <div className="tag-row">
        {data.overallSentiment && <span className={`tag tag-${sentClass}`}>{data.overallSentiment}</span>}
        {data.mediaRisk && <span className={`tag ${data.mediaRisk === 'Low' ? 'tag-green' : data.mediaRisk === 'High' ? 'tag-red' : 'tag-amber'}`}>Media Risk: {data.mediaRisk}</span>}
      </div>
      <p className="analyst-summary">{data.summary}</p>
      {data.keyThemes?.length > 0 && (
        <>
          <p className="detail-label">Key Narrative Themes</p>
          <TagRow items={data.keyThemes} type="gray" />
        </>
      )}
      {data.notableEvents?.length > 0 && (
        <>
          <div className="analyst-divider" />
          <p className="detail-label">Notable Developments</p>
          {data.notableEvents.slice(0, 3).map((ev, i) => (
            <div key={i} className="metric-row">
              <span className="metric-row-label" style={{ maxWidth: '65%', fontSize: 12 }}>{ev.event}</span>
              <span className={`tag ${ev.impact === 'Positive' ? 'tag-green' : ev.impact === 'Negative' ? 'tag-red' : 'tag-gray'}`} style={{ fontSize: 10 }}>{ev.impact}</span>
            </div>
          ))}
        </>
      )}
    </>
  );
}

function MoatBody({ data }) {
  const moatClass = data.moatType === 'Wide Moat' ? 'green' : data.moatType === 'No Moat' ? 'red' : 'amber';
  return (
    <>
      <div className="tag-row">
        {data.moatType && <span className={`tag tag-${moatClass}`}>{data.moatType}</span>}
        {data.durability && <span className={`tag tag-${data.durability === 'High' ? 'green' : data.durability === 'Low' ? 'red' : 'amber'}`}>Durability: {data.durability}</span>}
        {data.industryPosition && <span className="tag tag-gray">{data.industryPosition}</span>}
      </div>
      <p className="analyst-summary">{data.summary}</p>
      {data.moatSources?.length > 0 && (
        <>
          <p className="detail-label">Competitive Advantages</p>
          <BulletList items={data.moatSources} type="reason" />
        </>
      )}
      {data.threats?.length > 0 && (
        <>
          <div className="analyst-divider" />
          <p className="detail-label">Competitive Threats</p>
          <BulletList items={data.threats} type="risk" />
        </>
      )}
    </>
  );
}

function RiskBody({ data }) {
  const riskClass = ['Low','Very Low'].includes(data.overallRisk) ? 'green'
    : ['High','Very High'].includes(data.overallRisk) ? 'red' : 'amber';

  return (
    <>
      <div className="tag-row">
        {data.overallRisk && <span className={`tag tag-${riskClass}`}>{data.overallRisk} Risk</span>}
      </div>
      <p className="analyst-summary">{data.summary}</p>
      {data.riskFactors?.length > 0 && (
        <>
          <p className="detail-label">Risk Factors</p>
          {data.riskFactors.slice(0, 3).map((rf, i) => (
            <div key={i} className="metric-row">
              <span className="metric-row-label" style={{ maxWidth: '70%', fontSize: 12 }}>{rf.risk || rf}</span>
              {rf.severity && (
                <span className={`tag ${rf.severity === 'Low' ? 'tag-green' : rf.severity === 'High' ? 'tag-red' : 'tag-amber'}`} style={{ fontSize: 10 }}>
                  {rf.severity}
                </span>
              )}
            </div>
          ))}
        </>
      )}
      {data.keyRiskDriver && (
        <div className="highlight-box" style={{ marginTop: 12 }}>
          <p className="highlight-box-label">Primary Risk Driver</p>
          <p className="highlight-box-text">{data.keyRiskDriver}</p>
        </div>
      )}
    </>
  );
}

const BODIES = { financial: FinancialBody, market: MarketBody, news: NewsBody, moat: MoatBody, risk: RiskBody };

// ── Main export ───────────────────────────────────────────────────────────────
export default function AnalystCard({ icon, name, model, data, type, delay = 0 }) {
  const score = data?.score ?? data?.overallScore;
  const Body = BODIES[type] || FinancialBody;

  return (
    <div className="analyst-card" style={{ animationDelay: `${delay}ms` }}>
      <div className="analyst-card-header">
        <div className="analyst-card-identity">
          <div className="analyst-icon-wrap">{icon}</div>
          <div>
            <div className="analyst-card-name">{name}</div>
            <div className="analyst-card-model">{model}</div>
          </div>
        </div>
        <ScoreCircle score={score} />
      </div>

      <div className="analyst-card-body">
        {data?.error ? (
          <p style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            Insufficient data for this analysis dimension.
          </p>
        ) : (
          <Body data={data} />
        )}
      </div>
    </div>
  );
}
