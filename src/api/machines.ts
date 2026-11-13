import { api } from './client';
import type { Machine } from './types';

export function listMachines(): Promise<Machine[]> {
  return api<Machine[]>('/machines');
}
