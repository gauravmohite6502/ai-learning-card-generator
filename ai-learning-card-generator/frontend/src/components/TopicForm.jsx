export default function TopicForm({ topic, setTopic, onGenerate, disabled }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!disabled && topic.trim()) onGenerate();
  };

  return (
    <form className="topic-form" onSubmit={handleSubmit}>
      <label htmlFor="topic-input" className="topic-label">
        What do you want to learn about?
      </label>
      <div className="topic-row">
        <input
          id="topic-input"
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g. Photosynthesis, Newton's Laws, Artificial Intelligence"
          disabled={disabled}
          maxLength={80}
          autoComplete="off"
        />
        <button type="submit" disabled={disabled || !topic.trim()}>
          {disabled ? 'Generating…' : 'Generate'}
        </button>
      </div>
    </form>
  );
}
