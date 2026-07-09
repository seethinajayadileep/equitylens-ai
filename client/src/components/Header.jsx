export default function Header() {
  return (
    <header className="header">
      <div className="header-inner">
        <div className="header-brand">
          <div className="header-logo-mark">EL</div>
          <span className="header-brand-name">EquityLens <span>AI</span></span>
        </div>

        <div className="header-right">
          <span className="header-tag header-tag-gray">LangGraph.js</span>
          <span className="header-tag header-tag-gray">DeepSeek V4 Pro</span>
          <span className="header-tag header-tag-red">AI Research</span>
        </div>
      </div>
    </header>
  );
}
