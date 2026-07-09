import { useState, useRef, useCallback, useEffect } from 'react';
import Header from './components/Header.jsx';
import SearchBar from './components/SearchBar.jsx';
import PipelineView from './components/PipelineView.jsx';
import AnalystCard from './components/AnalystCard.jsx';
import RadarChart from './components/RadarChart.jsx';
import VerdictBanner from './components/VerdictBanner.jsx';
import MetricsGrid from './components/MetricsGrid.jsx';
import CompanyBanner from './components/CompanyBanner.jsx';
import PDFDownloadButton from './components/PDFDownloadButton.jsx';
import SystemDiagnosticsPanel from './components/SystemDiagnosticsPanel.jsx';

const API_URL = import.meta.env.VITE_API_URL || '';

const INIT_AGENTS = {
  financial: { status: 'pending', data: null },
  market:    { status: 'pending', data: null },
  news:      { status: 'pending', data: null },
  moat:      { status: 'pending', data: null },
  risk:      { status: 'pending', data: null },
  chief:     { status: 'pending', data: null },
};

const ANALYST_CONFIG = [
  { key: 'financial', icon: '📊', name: 'Financial Analyst',      model: 'DeepSeek V4 Flash',   type: 'financial' },
  { key: 'market',    icon: '📈', name: 'Market Sentinel',        model: 'DeepSeek V4 Flash',   type: 'market'    },
  { key: 'news',      icon: '📰', name: 'News & Sentiment',       model: 'DeepSeek V4 Flash',   type: 'news'      },
  { key: 'moat',      icon: '🏰', name: 'Competitive Moat Analyst', model: 'DeepSeek V4 Flash', type: 'moat'      },
  { key: 'risk',      icon: '⚠️',  name: 'Risk Assessor',          model: 'DeepSeek V4 Flash',   type: 'risk'      },
];

export default function App() {
  const [appState, setAppState] = useState('idle'); // idle | running | complete | error
  const [company, setCompany] = useState('');
  const [ticker, setTicker] = useState('');
  const [agents, setAgents] = useState(INIT_AGENTS);
  const [logs, setLogs] = useState([]);
  const [verdict, setVerdict] = useState(null);
  const [rawData, setRawData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [healthStatus, setHealthStatus] = useState(null);
  
  const esRef = useRef(null);
  const logsEndRef = useRef(null);

  useEffect(() => {
    fetch(`${API_URL}/api/research/health`)
      .then(res => res.json())
      .then(data => setHealthStatus(data))
      .catch(err => console.error('Failed to fetch health status:', err));
  }, []);

  const addLog = useCallback((msg, type = 'info') => {
    setLogs(prev => [...prev.slice(-40), { msg, type, time: new Date().toLocaleTimeString() }]);
  }, []);

  const startResearch = useCallback((companyName) => {
    setAppState('running');
    setAgents(INIT_AGENTS);
    setVerdict(null);
    setRawData(null);
    setTicker('');
    setCompany(companyName);
    setLogs([]);
    setErrorMsg('');

    let isCompleted = false;

    if (esRef.current) esRef.current.close();

    const url = `${API_URL}/api/research/stream?company=${encodeURIComponent(companyName)}`;
    const es  = new EventSource(url);
    esRef.current = es;

    es.addEventListener('connected', e => {
      if (isCompleted) return;
      const d = JSON.parse(e.data);
      addLog(d.message, 'info');
    });

    es.addEventListener('stage', e => {
      if (isCompleted) return;
      const d = JSON.parse(e.data);
      addLog(d.message, 'info');
    });

    es.addEventListener('ticker_resolved', e => {
      if (isCompleted) return;
      const d = JSON.parse(e.data);
      setTicker(d.ticker);
      setCompany(d.companyFullName || companyName);
      addLog(d.message, 'success');
    });

    es.addEventListener('data_ready', e => {
      if (isCompleted) return;
      const d = JSON.parse(e.data);
      setRawData(d.rawData);
      addLog(d.message, 'success');
    });

    es.addEventListener('warning', e => {
      if (isCompleted) return;
      const d = JSON.parse(e.data);
      addLog(d.message, 'warning');
    });

    es.addEventListener('agent_start', e => {
      if (isCompleted) return;
      const d = JSON.parse(e.data);
      setAgents(prev => ({ ...prev, [d.agent]: { ...prev[d.agent], status: 'running' } }));
      addLog(`Initiating ${d.agentName || d.agent} analysis...`, 'info');
    });

    es.addEventListener('agent_complete', e => {
      if (isCompleted) return;
      const d = JSON.parse(e.data);
      setAgents(prev => ({ ...prev, [d.agent]: { status: 'complete', data: d.result } }));
      const isChief = d.agent === 'chief';
      const score = d.result?.score ?? d.result?.overallScore;
      addLog(`${d.agentName || d.agent} completed — Score: ${score ?? '—'}/${isChief ? '100' : '10'}`, 'success');
    });

    es.addEventListener('verdict', e => {
      if (isCompleted) return;
      const d = JSON.parse(e.data);
      setVerdict(d.verdict);
      setAgents(prev => ({
        ...prev,
        chief: { status: 'complete', data: { verdict: d.verdict?.verdict, overallScore: d.verdict?.overallScore } },
      }));
      addLog(`Recommendation issued: ${d.verdict?.verdict} — ${d.verdict?.overallScore}/100`, 'success');
    });

    es.addEventListener('done', () => {
      if (isCompleted) return;
      isCompleted = true;
      addLog('Research pipeline complete.', 'success');
      setAppState('complete');
      es.close();
    });

    es.addEventListener('error', e => {
      if (isCompleted) return;
      try {
        const d = JSON.parse(e.data);
        setErrorMsg(d.message || 'An unexpected error occurred.');
        addLog(`Error: ${d.message}`, 'warning');
      } catch {
        addLog('Connection interrupted. Please retry.', 'warning');
        setErrorMsg('The connection was interrupted. Please try again.');
      }
      isCompleted = true;
      setAppState('error');
      es.close();
    });

    es.onerror = () => {
      if (!isCompleted) {
        isCompleted = true;
        setAppState('error');
        es.close();
      }
    };
  }, [addLog]);

  useEffect(() => () => esRef.current?.close(), []);

  const isRunning = appState === 'running';
  const hasResults = appState === 'complete' || (appState === 'running' && rawData) || (appState === 'error' && verdict);
  const analystScores = verdict?.analystScores || {};

  return (
    <div className="app">
      <Header />

      {/* ── Hero ──────────────────────────────────────────────────── */}
      <section className="hero">
        <div className="hero-eyebrow">Institutional-Grade Investment Research</div>

        <h1 className="hero-heading">
          Research Any Company.<br />
          <span className="hero-heading-accent">Get a Definitive Verdict.</span>
        </h1>

        <p className="hero-subheading">
          Five specialist AI analysts independently evaluate a company's financials,
          market position, news sentiment, competitive moat, and risk profile.
          A Chief Analyst synthesizes their findings into one clear recommendation.
        </p>

        <div className="hero-stats-row">
          <div className="hero-stat-item">
            <div className="hero-stat-value">5</div>
            <div className="hero-stat-label">AI Analysts</div>
          </div>
          <div className="hero-stat-item">
            <div className="hero-stat-value">2</div>
            <div className="hero-stat-label">Data Sources</div>
          </div>
          <div className="hero-stat-item">
            <div className="hero-stat-value">~60s</div>
            <div className="hero-stat-label">Per Report</div>
          </div>
          <div className="hero-stat-item">
            <div className="hero-stat-value">V4</div>
            <div className="hero-stat-label">DeepSeek Model</div>
          </div>
        </div>

        <SearchBar onSubmit={startResearch} isLoading={isRunning} />
        <SystemDiagnosticsPanel healthStatus={healthStatus} />
      </section>

      {/* ── Research Progress ─────────────────────────────────────── */}
      {(isRunning || (logs.length > 0 && !hasResults)) && (
        <PipelineView agents={agents} logs={logs} />
      )}

      {/* ── Results ───────────────────────────────────────────────── */}
      {hasResults && (
        <>
          {/* Company banner */}
          <CompanyBanner
            company={company}
            ticker={ticker}
            rawData={rawData}
            verdict={verdict}
          />

          {/* Financial metrics strip */}
          {rawData && (
            <section className="metrics-section">
              <MetricsGrid rawData={rawData} />
            </section>
          )}

          {/* Two-column: analyst cards + sticky sidebar */}
          <section className="analysis-section">
            <div className="container">
              <div className="analysis-layout">

                {/* LEFT: Analyst Reports */}
                <div>
                  <p className="section-heading">Analyst Committee Reports</p>
                  <div className="analyst-cards-grid">
                    {ANALYST_CONFIG.map((cfg, i) => {
                      const agent = agents[cfg.key];
                      if (!agent?.data) return null;
                      return (
                        <AnalystCard
                          key={cfg.key}
                          icon={cfg.icon}
                          name={cfg.name}
                          model={cfg.model}
                          data={agent.data}
                          type={cfg.type}
                          delay={i * 80}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* RIGHT: Sticky sidebar */}
                {verdict && (
                  <div className="results-sidebar">

                    {/* Score radar */}
                    <div className="sidebar-card">
                      <div className="sidebar-card-header">
                        <div className="sidebar-card-title">Performance Scores</div>
                      </div>
                      <div className="sidebar-card-body">
                        <div className="radar-wrap">
                          <RadarChart scores={analystScores} />
                        </div>
                        {[
                          { key: 'financial', icon: '📊', label: 'Financial Health' },
                          { key: 'market',    icon: '📈', label: 'Market Position' },
                          { key: 'news',      icon: '📰', label: 'News Sentiment' },
                          { key: 'moat',      icon: '🏰', label: 'Competitive Moat' },
                          { key: 'risk',      icon: '⚠️',  label: 'Risk Profile' },
                        ].map(({ key, icon, label }) => (
                          <div className="score-legend-row" key={key}>
                            <span className="legend-icon">{icon}</span>
                            <span className="legend-name">{label}</span>
                            <div className="legend-bar-wrap">
                              <div
                                className="legend-bar"
                                style={{ width: `${((analystScores[key] || 0) / 10) * 100}%` }}
                              />
                            </div>
                            <span className="legend-score">{analystScores[key] ?? '—'}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Verdict preview */}
                    <div className="sidebar-card">
                      <div className="sidebar-card-header">
                        <div className="sidebar-card-title">Committee Decision</div>
                      </div>
                      <div className="sidebar-card-body">
                        <div className={`verdict-preview-badge ${verdict.verdict?.toLowerCase()}`}>
                          <div className="verdict-preview-word">{verdict.verdict}</div>
                          <div className="verdict-preview-score">{verdict.overallScore}/100 composite score</div>
                        </div>

                        {[
                          { label: 'Conviction Level', value: verdict.conviction },
                          { label: 'Time Horizon',     value: verdict.timeHorizon },
                          { label: 'Price Target',     value: verdict.priceTarget },
                        ].filter(r => r.value).map(({ label, value }) => (
                          <div key={label} className="sidebar-meta-row">
                            <span className="sidebar-meta-label">{label}</span>
                            <span className="sidebar-meta-value">{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                )}
              </div>
            </div>
          </section>

        </>
      )}

      {/* Full-width verdict banner (always discoverable) */}
      <section className="verdict-section">
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <p className="section-heading" style={{ marginBottom: 0 }}>
              Investment Recommendation — DeepSeek V4 Pro
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
              <PDFDownloadButton 
                companyName={company} 
                ticker={ticker} 
                rawData={rawData} 
                verdict={verdict || {}} 
                analystResults={ANALYST_CONFIG.map(cfg => ({ agent: cfg.name, data: agents[cfg.key]?.data })).filter(a => a.data)} 
                disabled={appState === 'error' || appState === 'running' || !verdict} 
              />
              {(!verdict || appState === 'running') && (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Available after final verdict.
                </span>
              )}
            </div>
          </div>
          {verdict ? (
            <VerdictBanner verdict={verdict} company={company} ticker={ticker} />
          ) : (
            <div style={{ padding: '24px', border: '1px dashed var(--border)', borderRadius: 'var(--radius)', textAlign: 'center', color: 'var(--text-muted)' }}>
              Awaiting Chief Analyst verdict...
            </div>
          )}
        </div>
      </section>

      {/* ── Error state ───────────────────────────────────────────── */}
      {appState === 'error' && !verdict && errorMsg && (
        <div className="container" style={{ padding: '40px 24px' }}>
          <div style={{
            background: 'var(--pass-bg)',
            border: '1px solid var(--pass-border)',
            borderRadius: 'var(--radius)',
            padding: '20px 24px',
            color: 'var(--pass)',
            fontSize: 14,
            fontFamily: 'var(--font-mono)',
          }}>
            ✕ {errorMsg}
          </div>
        </div>
      )}

      {/* ── Footer ────────────────────────────────────────────────── */}
      <footer className="footer">
        Powered by{' '}
        <a href="https://langchain-ai.github.io/langgraphjs/" target="_blank" rel="noreferrer">LangGraph.js</a>
        {' · '}
        <a href="https://www.alibabacloud.com/en/product/qwen" target="_blank" rel="noreferrer">DeepSeek V4 via Qwen Cloud</a>
        {' · '}Alpha Vantage · Finnhub
        &nbsp;·&nbsp;
        Built for InsideIIM × Altuni AI Labs
      </footer>
    </div>
  );
}
