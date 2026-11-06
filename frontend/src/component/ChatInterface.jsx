import { useState } from 'react';

const configuredApiBase =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_BACKEND_URL ||
  'http://localhost:5000';
const normalizedApiBase = configuredApiBase.replace(/\/+$/, '');
const CHAT_API_URL = `${/\/api$/i.test(normalizedApiBase)
  ? normalizedApiBase
  : `${normalizedApiBase}/api`}/chat`;

export default function ChatInterface() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const submittedQuestion = question.trim();
    if (!submittedQuestion || isLoading) return;

    setError('');
    setAnswer('');
    setIsLoading(true);

    try {
      const response = await fetch(CHAT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: submittedQuestion }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'The chat request failed.');
      }

      setAnswer(data.answer);
    } catch (requestError) {
      setError(requestError.message || 'Unable to reach the chat service.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section style={{ width: '100%', maxWidth: 720, margin: '0 auto', textAlign: 'left' }}>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
        <label htmlFor="support-question">How can we help?</label>
        <textarea
          id="support-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask a question..."
          rows={4}
          required
          style={{ width: '100%', boxSizing: 'border-box', padding: 12, font: 'inherit' }}
        />
        <button type="submit" disabled={isLoading || !question.trim()}>
          {isLoading ? 'Thinking…' : 'Send question'}
        </button>
      </form>

      {error && <p role="alert" style={{ marginTop: 16 }}>{error}</p>}
      {answer && (
        <div role="status" style={{ marginTop: 24, whiteSpace: 'pre-wrap' }}>
          {answer}
        </div>
      )}
    </section>
  );
}
