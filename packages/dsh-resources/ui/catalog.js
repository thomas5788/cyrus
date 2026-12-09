import { useEffect, useState } from 'react';

const API = '/api/homelab/resources';
const REQUEST_TIMEOUT_MS = 10000;

export function useCatalog(sessionId) {
  const [state, setState] = useState({ kind: 'loading' });
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let active = true;
    setState({ kind: 'loading' });
    readCatalog(sessionId, controller.signal).then(
      (catalog) => {
        if (active) {
          setState({ kind: 'loaded', catalog });
        }
      },
      () => {
        if (active) {
          setState({ kind: 'failed' });
        }
      },
    );
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [revision, sessionId]);

  return { state, refresh: () => setRevision((current) => current + 1) };
}

async function readCatalog(sessionId, signal) {
  const url = sessionId ? `${API}?session=${encodeURIComponent(sessionId)}` : API;
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error('Resource request failed');
  }
  return response.json();
}
