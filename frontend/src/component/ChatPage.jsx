import { Link } from 'react-router-dom';
import ChatInterface from './ChatInterface';

export default function ChatPage() {
  return (
    <main style={{ maxWidth: 900, margin: '0 auto', padding: '32px 24px', width: '100%', boxSizing: 'border-box' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 32 }}>
        <h1 style={{ margin: 0 }}>Help &amp; Support</h1>
        <Link to="/">Back to Huduma Market</Link>
      </header>
      <ChatInterface />
    </main>
  );
}
