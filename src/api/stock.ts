import { api } from './client';
import type { StockItem } from './types';

/** Inventaire des matières premières, en lecture seule (le fabmanager le tient à jour). */
export function listStock(): Promise<StockItem[]> {
  return api<StockItem[]>('/stock-items');
}
