import { create } from 'zustand';
import { Incident, WebSocketMessage } from '../types';

interface IncidentState {
  incidents: Incident[];
  liveUpdates: WebSocketMessage[];
  setIncidents: (incidents: Incident[]) => void;
  addOrUpdateIncident: (incident: Incident) => void;
  removeIncident: (id: string) => void;
  addLiveUpdate: (update: WebSocketMessage) => void;
  clearLiveUpdates: () => void;
}

export const useIncidentStore = create<IncidentState>((set) => ({
  incidents: [],
  liveUpdates: [],

  setIncidents: (incidents) => set({ incidents }),

  addOrUpdateIncident: (incident) =>
    set((state) => {
      const exists = state.incidents.find((i) => i.id === incident.id);
      if (exists) {
        return {
          incidents: state.incidents.map((i) => (i.id === incident.id ? incident : i)),
        };
      }
      return { incidents: [incident, ...state.incidents] };
    }),

  removeIncident: (id) =>
    set((state) => ({
      incidents: state.incidents.filter((i) => i.id !== id),
    })),

  addLiveUpdate: (update) =>
    set((state) => ({
      liveUpdates: [update, ...state.liveUpdates].slice(0, 10),
    })),

  clearLiveUpdates: () => set({ liveUpdates: [] }),
}));
