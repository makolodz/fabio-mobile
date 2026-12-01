import { api } from './client';
import type { Machine } from './types';

export function listMachines(): Promise<Machine[]> {
  return api<Machine[]>('/machines');
}

/** Allumer / éteindre la prise d'une machine (fabmanager). L'état réel revient par le flux temps réel. */
export function setPlug(machineId: string, on: boolean): Promise<{ id: string }> {
  return api(`/machines/${encodeURIComponent(machineId)}/plug`, { method: 'POST', body: JSON.stringify({ on }) });
}

export type HistorySeries = {
  sensorId: string;
  kind: 'power' | 'pm' | 'voc' | 'temperature' | 'presence';
  unit: string | null;
  points: { at: string; value: number }[];
};

/** Historique moyenné d'une machine (capteurs rattachés), sur 24 h ou 7 jours. */
export function machineHistory(machineId: string, range: '24h' | '7d'): Promise<{ series: HistorySeries[] }> {
  return api(`/machines/${encodeURIComponent(machineId)}/history?range=${range}`);
}
