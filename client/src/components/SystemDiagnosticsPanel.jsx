export default function SystemDiagnosticsPanel({ healthStatus }) {
  if (!healthStatus) return null;
  return (
    <div className="system-diagnostics">
      <div className="system-diagnostics-title">System Diagnostics</div>
      <div className="system-diagnostics-item">Provider: <strong>{healthStatus.provider}</strong></div>
      <div className="system-diagnostics-item">Analysts: <strong>{healthStatus.models?.fastAgent || 'deepseek-v4-flash'}</strong></div>
      <div className="system-diagnostics-item">Chief: <strong>{healthStatus.models?.chiefAnalyst || 'deepseek-v4-pro'}</strong></div>
      <div className="system-diagnostics-item">Data: <strong>Alpha Vantage + Finnhub</strong></div>
    </div>
  );
}
