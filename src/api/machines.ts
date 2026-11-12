import { mockMachines } from '@/mocks/data';

import { api } from './client';
import { USE_MOCKS } from './config';
import type { Machine } from './types';

export async function listMachines(): Promise<Machine[]> {
  if (USE_MOCKS) return mockMachines.map((m) => ({ ...m }));
  return api<Machine[]>('/machines');
}
