import { useCallback, useRef, useState } from 'react';
import { useWebSocket } from './hooks/useWebSocket';
import TopicForm from './components/TopicForm';
import ModeToggle from './components/ModeToggle';
import LearningCard from './components/LearningCard';
import StatusConsole from './components/StatusConsole';
import './App.css';

const EMPTY_CARDS = [{ status: 'idle' }, { status: 'idle' }, { status: 'idle' }];
const MAX_LOG_LINES = 30;

export default function App() {
  const [topic, setTopic] = useState('');
  const [mode, setMode] = useState('success');
  const [cards, setCards] = useState(EMPTY_CARDS);
  const [isGenerating, setIsGenerating] = useState(false);
  const [retryingCard, setRetryingCard] = useState(null);
  const [completed, setCompleted] = useState(false);
  const [logLines, setLogLines] = useState([]);

  
  const activeTopicRef = useRef('');

  const log = useCallback((text, kind = 'info') => {
    setLogLines((prev) => [...prev.slice(-(MAX_LOG_LINES - 1)), { text, kind }]);
  }, []);

  const handleMessage = useCallback((data) => {
    switch (data.type) {
      case 'connected':
        log(`connected${data.mockMode ? ' (mock AI mode — no OPENAI_API_KEY set)' : ''}`, 'info');
        break;

      case 'status':
        log(data.message, 'info');
        break;

      case 'card_loading':
        log(`card ${data.cardNumber}: generating…`, 'info');
        setCards((prev) =>
          prev.map((c, i) => (i === data.cardNumber - 1 ? { status: 'loading' } : c))
        );
        break;

      case 'card_success':
        log(`card ${data.cardNumber}: done`, 'success');
        setCards((prev) =>
          prev.map((c, i) =>
            i === data.cardNumber - 1 ? { status: 'success', ...data.card } : c
          )
        );
        setRetryingCard((prev) => (prev === data.cardNumber ? null : prev));
        break;

      case 'card_error':
        log(`card ${data.cardNumber}: failed — ${data.message}`, 'error');
        setCards((prev) =>
          prev.map((c, i) =>
            i === data.cardNumber - 1 ? { status: 'error', error: data.message } : c
          )
        );
        setRetryingCard((prev) => (prev === data.cardNumber ? null : prev));
        break;

      case 'generation_halted':
        log(data.message, 'error');
        setIsGenerating(false);
        break;

      case 'complete':
        log(data.message, 'success');
        setIsGenerating(false);
        setCompleted(true);
        break;

      case 'error':
        log(`error: ${data.message}`, 'error');
        setIsGenerating(false);
        break;

      default:
        log(`unknown message: ${data.type}`, 'muted');
    }
  }, [log]);

  const { send, isConnected } = useWebSocket(handleMessage);

  const handleGenerate = useCallback(() => {
    const trimmed = topic.trim();
    if (!trimmed) return;

    activeTopicRef.current = trimmed;
    setCards(EMPTY_CARDS);
    setCompleted(false);
    setIsGenerating(true);
    setLogLines([]);
    log(`→ sending generate request for "${trimmed}" (${mode} mode)`, 'info');
    send({ type: 'generate', topic: trimmed, mode });
  }, [topic, mode, send, log]);

  const handleRetry = useCallback(
    (cardNumber) => {
      setRetryingCard(cardNumber);
      setCards((prev) =>
        prev.map((c, i) => (i === cardNumber - 1 ? { status: 'loading' } : c))
      );
      log(`→ retrying card ${cardNumber}`, 'info');
      send({ type: 'retry', topic: activeTopicRef.current, cardNumber });
    },
    [send, log]
  );

  return (
    <div className="app-shell">
      <header className="app-header">
        <p className="app-eyebrow">react · node.js · openai · websockets</p>
        <h1>AI Learning Card Generator</h1>
        <p className="app-subtitle">
          Enter any topic and watch three learning cards stream in live, one at a time.
        </p>
      </header>

      <main className="app-main">
        <section className="controls">
          <TopicForm
            topic={topic}
            setTopic={setTopic}
            onGenerate={handleGenerate}
            disabled={isGenerating}
          />
          <ModeToggle mode={mode} setMode={setMode} disabled={isGenerating} />
        </section>

        {completed && (
          <div className="completion-banner" role="status">
            All 3 cards generated successfully for "{activeTopicRef.current}".
          </div>
        )}

        <section className="cards-grid">
          {cards.map((card, i) => (
            <LearningCard
              key={i}
              index={i}
              card={card}
              retrying={retryingCard === i + 1}
              onRetry={() => handleRetry(i + 1)}
            />
          ))}
        </section>

        <StatusConsole lines={logLines} connected={isConnected} />
      </main>

      <footer className="app-footer">
        <p>Backend streams cards over a single persistent WebSocket connection.</p>
      </footer>
    </div>
  );
}
