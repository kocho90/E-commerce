import { useState } from 'react'

function Chatbot() {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const submittedQuestion = question.trim()

    if (!submittedQuestion || isLoading) return

    setMessages((currentMessages) => [
      ...currentMessages,
      { role: 'user', text: submittedQuestion },
    ])
    setQuestion('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: submittedQuestion }),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.message || 'The chat request failed.')
      }

      const answers = Array.isArray(data.answers)
        ? data.answers.filter((answer) => answer && typeof answer.text === 'string')
        : []
      setMessages((currentMessages) => [
        ...currentMessages,
        {
          role: 'assistant',
          text: answers.length
            ? answers.map((answer) => answer.text).filter(Boolean).join('\n\n')
            : 'I could not find a matching answer. Try asking another way.',
        },
      ])
    } catch (error) {
      setMessages((currentMessages) => [
        ...currentMessages,
        {
          role: 'error',
          text: error instanceof Error ? error.message : 'Unable to reach the chat service.',
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="chatbot">
      <header className="chatbot-header">
        <div className="chatbot-mark" aria-hidden="true">K</div>
        <div>
          <p className="chatbot-eyebrow">KOCHO E-COMMERCE</p>
          <h1>Help centre</h1>
        </div>
        <span className="chatbot-status"><span /> Online</span>
      </header>

      <section className="chat-panel" aria-label="Chat with support">
        <div className="chat-messages" aria-live="polite">
          {messages.length === 0 && (
            <div className="chat-welcome">
              <span className="welcome-icon" aria-hidden="true">✦</span>
              <h2>How can we help?</h2>
              <p>Ask a question and our help centre will find the most relevant information.</p>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              className={`chat-message chat-message-${message.role}`}
              key={`${message.role}-${index}`}
            >
              {message.text}
            </div>
          ))}

          {isLoading && (
            <div className="chat-message chat-message-assistant" role="status">
              Finding an answer…
            </div>
          )}
        </div>

        <form className="chat-form" onSubmit={handleSubmit}>
          <label className="visually-hidden" htmlFor="chat-question">
            Your question
          </label>
          <textarea
            id="chat-question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Type your question…"
            rows={1}
            maxLength={2000}
            disabled={isLoading}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                event.currentTarget.form.requestSubmit()
              }
            }}
          />
          <button type="submit" disabled={isLoading || !question.trim()}>
            {isLoading ? 'Sending…' : 'Send'}
          </button>
        </form>
        <p className="chat-hint">Enter to send · Shift + Enter for a new line</p>
      </section>
    </main>
  )
}

export default Chatbot
