import { mockCurrentJob } from '@/mocks/print-jobs';

import { api } from './client';
import { USE_MOCKS } from './config';
import type { PrintJob } from './types';

export async function getCurrentPrintJob(machineId: string): Promise<PrintJob | null> {
  if (USE_MOCKS) return mockCurrentJob(machineId);
  return api<PrintJob | null>(`/print-jobs/current?machine_id=${encodeURIComponent(machineId)}`);
}
