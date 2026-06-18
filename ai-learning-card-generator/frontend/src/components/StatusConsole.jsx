export default function StatusConsole({ lines, connected }) {
  return (
    <div className="status-console">
      <div className="console-header">
        <span className={`conn-dot ${connected ? 'on' : 'off'}`} aria-hidden="true" />
        <span>websocket · {connected ? 'connected' : 'disconnected'}</span>
      </div>
      <div className="console-body" role="log" aria-live="polite">
        {lines.length === 0 && <div className="console-line muted">// waiting for activity</div>}
        {lines.map((line, i) => (
          <div key={i} className={`console-line ${line.kind}`}>
            {line.text}
          </div>
        ))}
      </div>
    </div>
  );
}
