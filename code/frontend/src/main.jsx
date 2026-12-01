import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

const apiBase = import.meta.env.VITE_API_BASE_URL || '/api/v1';

function App() {
  const [status, setStatus] = useState('Checking API connection…');

  useEffect(() => {
    const request = new AbortController();
    const timeout = setTimeout(() => request.abort(), 5000);

    async function checkStatus() {
      try {
        const response = await fetch(`${apiBase}/status`, { signal: request.signal });
        if (!response.ok || (await response.json()).status !== 'UP') {
          throw new Error('Unexpected API status');
        }
        setStatus('Planner API connected.');
      } catch {
        setStatus('Planner API unavailable. In a separate terminal, open code/backend and run `mvn spring-boot:run`. Leave it running, then reload this page.');
      } finally {
        clearTimeout(timeout);
      }
    }

    checkStatus();
    return () => {
      clearTimeout(timeout);
      request.abort();
    };
  }, []);

  return (
    <main>
      <h1>Hindmap Road Trip Planner</h1>
      <p>Plan a multiday road trip with fuel stops, rest breaks, and overnight stays.</p>
      <h2>Delhi–Ladakh demo</h2>
      <p>Route planning is not available in this starter yet.</p>
      <p role="status">{status}</p>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
