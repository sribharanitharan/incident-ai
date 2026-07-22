import { useEffect, useRef } from 'react';
import { websocketService } from '../services/websocketService';
import { useIncidentStore } from '../store/incidentStore';
import { WebSocketMessage } from '../types';

export function useWebSocket() {
  const addOrUpdateIncident = useIncidentStore((s) => s.addOrUpdateIncident);
  const removeIncident = useIncidentStore((s) => s.removeIncident);
  const addLiveUpdate = useIncidentStore((s) => s.addLiveUpdate);
  const connectedRef = useRef(false);

  useEffect(() => {
    if (connectedRef.current) return;
    connectedRef.current = true;

    websocketService.connect(() => {
      // Subscribe to all incident updates
      websocketService.subscribe('/topic/incidents', (msg) => {
        const update = msg as WebSocketMessage;
        addLiveUpdate(update);

        if (update.action === 'DELETED' && update.incident?.id) {
          removeIncident(update.incident.id);
        } else if (update.incident) {
          addOrUpdateIncident(update.incident);
        }
      });
    });

    return () => {
      websocketService.disconnect();
      connectedRef.current = false;
    };
  }, []);
}

export function useIncidentWebSocket(incidentId: string, onUpdate: (msg: WebSocketMessage) => void) {
  useEffect(() => {
    if (!incidentId) return;

    const unsub1 = websocketService.subscribe(`/topic/incidents/${incidentId}`, (msg) => {
      onUpdate(msg as WebSocketMessage);
    });

    const unsub2 = websocketService.subscribe(`/topic/comments/${incidentId}`, (msg) => {
      onUpdate(msg as WebSocketMessage);
    });

    return () => {
      unsub1();
      unsub2();
    };
  }, [incidentId]);
}
