// DONNÉES SIMULÉES : valeurs fictives, pas de vraie mesure.
import type { Machine } from '@/api/types';

const now = () => new Date().toISOString();

export const mockMachines: Machine[] = [
  { id: 'printer-1', name: 'Imprimante 3D', kind: 'printer3d', remote_start_allowed: true, state: 'free', power_w: 2, state_at: now() },
  { id: 'laser-1', name: 'Découpeuse laser', kind: 'laser', remote_start_allowed: false, state: 'running', power_w: 420, state_at: now() },
  { id: 'cnc-1', name: 'Fraiseuse CNC', kind: 'cnc', remote_start_allowed: false, state: 'unknown', power_w: null, state_at: null },
];
