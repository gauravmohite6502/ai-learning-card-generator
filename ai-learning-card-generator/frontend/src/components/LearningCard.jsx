export default function LearningCard({ index, card, onRetry, retrying }) {
  const status = card?.status || 'idle';
  const tilt = index % 2 === 0 ? '-1.4deg' : '1.4deg';

  return (
    <div className={`learning-card status-${status}`} style={{ '--tilt': tilt }}>
      <div className="card-notch" aria-hidden="true" />
      <div className="card-index">Card {index + 1} / 3</div>

      {status === 'idle' && (
        <div className="card-body idle">
          <p>Waiting to generate…</p>
        </div>
      )}

      {status === 'loading' && (
        <div className="card-body loading">
          <div className="spinner" aria-hidden="true" />
          <p>Generating card {index + 1}…</p>
        </div>
      )}

      {status === 'error' && (
        <div className="card-body error">
          <p className="error-title">Generation failed</p>
          <p className="error-message">{card.error}</p>
          <button className="retry-btn" onClick={onRetry} disabled={retrying}>
            {retrying ? 'Retrying…' : 'Retry card'}
          </button>
        </div>
      )}

      {status === 'success' && (
        <div className="card-body success">
          <h3 className="card-title">{card.title}</h3>
          <p className="card-concept">{card.keyConcept}</p>
          <div className="card-funfact">
            <span className="funfact-label">Fun fact</span>
            <p>{card.funFact}</p>
          </div>
        </div>
      )}
    </div>
  );
}
