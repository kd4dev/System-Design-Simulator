export function createSimulationSocket(simulationId: string, token: string | null) {
  let ws: WebSocket;
  let reconnectTimeout: ReturnType<typeof setTimeout>;
  let backoff = 1000;
  let closed = false;

  const connect = (callbacks: { onMessage: (msg: any) => void; onClose: () => void; onError: (err: any) => void }) => {
    // API URL defaults to http://localhost:8000
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const wsBase = apiUrl.replace(/^http/, 'ws').replace(/\/api$/, '');
    const wsEndpoint = `${wsBase}/ws/simulation/${simulationId}${token ? `?token=${token}` : ''}`;
    
    try {
      ws = new WebSocket(wsEndpoint);
      ws.onmessage = (e) => {
        try {
          callbacks.onMessage(JSON.parse(e.data));
        } catch {
          callbacks.onMessage(e.data);
        }
      };
      ws.onerror = callbacks.onError;
      ws.onclose = () => {
        callbacks.onClose();
        if (!closed) {
          reconnectTimeout = setTimeout(() => connect(callbacks), backoff);
          backoff = Math.min(backoff * 2, 30000);
        }
      };
    } catch (err) {
      callbacks.onError(err);
    }
  };

  return {
    connect,
    close: () => {
      closed = true;
      clearTimeout(reconnectTimeout);
      if (ws) ws.close();
    }
  };
}