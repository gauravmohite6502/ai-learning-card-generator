export default function ModeToggle({ mode, setMode, disabled }) {
  return (
    <div className="mode-toggle" role="group" aria-label="Test scenario">
      <span className="mode-toggle-label">Test scenario</span>
      <div className="mode-toggle-buttons">
        <button
          type="button"
          className={mode === 'success' ? 'active success' : ''}
          onClick={() => setMode('success')}
          disabled={disabled}
          aria-pressed={mode === 'success'}
        >
          Success mode
        </button>
        <button
          type="button"
          className={mode === 'failure' ? 'active failure' : ''}
          onClick={() => setMode('failure')}
          disabled={disabled}
          aria-pressed={mode === 'failure'}
        >
          Failure mode
        </button>
      </div>
      <p className="mode-toggle-hint">
        {mode === 'success'
          ? 'All 3 cards will stream in and complete normally.'
          : 'Cards 1 and 2 succeed. Card 3 fails on purpose so you can test Retry.'}
      </p>
    </div>
  );
}
