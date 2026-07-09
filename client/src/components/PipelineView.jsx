const STEPS = [
  { key: 'resolver', icon: '🔍', label: 'Resolve',   sub: 'Ticker & Profile' },
  { key: 'financial',icon: '📊', label: 'Financial', sub: 'Fundamentals' },
  { key: 'market',   icon: '📈', label: 'Market',    sub: 'Price Action' },
  { key: 'news',     icon: '📰', label: 'News',      sub: 'Sentiment' },
  { key: 'moat',     icon: '🏰', label: 'Moat',      sub: 'Competitive Edge' },
  { key: 'risk',     icon: '⚠️', label: 'Risk',      sub: 'Assessment' },
  { key: 'chief',    icon: '🧠', label: 'Synthesis', sub: 'DeepSeek V4 Pro' },
];

function getStepStatus(key, agents) {
  if (key === 'resolver') {
    // Resolver is done if any agent has started or data is available
    const anyStarted = Object.values(agents).some(a => a.status !== 'pending');
    return anyStarted ? 'complete' : 'running';
  }
  const agent = agents[key];
  if (!agent) return 'pending';
  return agent.status;
}

export default function PipelineView({ agents, logs }) {
  return (
    <section className="progress-section">
      <div className="container">
        {/* Horizontal step indicators */}
        <div className="pipeline-steps">
          {STEPS.map((step, i) => {
            const status = getStepStatus(step.key, agents);
            const data = agents[step.key]?.data;
            const score = data?.score ?? data?.overallScore;
            const isLast = i === STEPS.length - 1;

            return (
              <div key={step.key} className={`pipeline-step ${status}`}>
                <div className="pipeline-step-body">
                  <div className="pipeline-step-icon">
                    {status === 'complete' ? '✓' : step.icon}
                  </div>
                  <div className="pipeline-step-label">{step.label}</div>
                  <div className="pipeline-step-score">
                    {status === 'complete' && score != null
                      ? `${score}${step.key === 'chief' ? '/100' : '/10'}`
                      : status === 'running'
                      ? '...'
                      : step.sub}
                  </div>
                </div>
                {!isLast && (
                  <div className={`pipeline-connector ${status === 'complete' ? 'done' : ''}`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Live console */}
        {logs.length > 0 && (
          <div className="progress-console">
            <div className="console-bar">
              <span className="console-dot dot-red" />
              <span className="console-dot dot-yellow" />
              <span className="console-dot dot-green" />
              <span className="console-title">research-pipeline — live output</span>
            </div>
            <div className="console-body">
              {logs.slice(-10).map((log, i) => (
                <div key={i} className="console-line">
                  <span className="console-ts">{log.time}</span>
                  <span className={`console-msg ${log.type}`}>{log.msg}</span>
                </div>
              ))}
              <span className="console-cursor" />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
