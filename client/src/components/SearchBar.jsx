import { useState } from 'react';

const EXAMPLES = ['Apple', 'Infosys', 'Tesla', 'NVIDIA', 'Zomato'];

export default function SearchBar({ onSubmit, isLoading }) {
  const [value, setValue] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = value.trim();
    if (trimmed && !isLoading) onSubmit(trimmed);
  }

  function handleChip(name) {
    setValue(name);
    if (!isLoading) onSubmit(name);
  }

  return (
    <div className="search-container">
      <form className="search-form" onSubmit={handleSubmit} id="research-form">
        <div className="search-input-wrap">
          <span className="search-input-icon">🔍</span>
          <input
            id="company-search-input"
            className="search-input"
            type="text"
            placeholder="Enter company name — e.g. Apple, Infosys, Tesla..."
            value={value}
            onChange={e => setValue(e.target.value)}
            disabled={isLoading}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <button
          id="research-submit-btn"
          className="search-btn"
          type="submit"
          disabled={isLoading || !value.trim()}
        >
          {isLoading ? (
            <><span className="spinner" /> Processing...</>
          ) : (
            <>Generate Report →</>
          )}
        </button>
      </form>

      <div className="search-examples">
        <span className="search-examples-label">Quick search:</span>
        {EXAMPLES.map(ex => (
          <button
            key={ex}
            className="search-chip"
            onClick={() => handleChip(ex)}
            disabled={isLoading}
            type="button"
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}
