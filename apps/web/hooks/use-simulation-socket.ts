import { useEffect, useState } from 'react';
import { createSimulationSocket } from '../lib/ws';
import { useSimulationStore } from '../stores/simulation-store';
import { useAuthStore } from '../stores/auth-store';

export function useSimulationSocket(simulationId: string) {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const token = useAuthStore(s => s.token);
  const addLiveMetric = useSimulationStore(s => s.addLiveMetric);

  useEffect(() => {
    if (!simulationId) return;

    const socket = createSimulationSocket(simulationId, token);
    
    socket.connect({
      onMessage: (msg) => { addLiveMetric(msg); setIsConnected(true); },
      onClose: () => setIsConnected(false),
      onError: (err) => setError('Socket error')
    });

    return () => socket.close();
  }, [simulationId, token, addLiveMetric]);

  return { isConnected, error };
}
