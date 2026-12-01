import type { Machine, MachineKind } from './types';

/**
 * Groupe de machines identiques (même modèle). Une machine sans modèle forme un groupe d'une unité,
 * affiché et réservé exactement comme avant.
 */
export type MachineGroup = {
  key: string;
  /** Nom affiché : le modèle pour un groupe, le nom de la machine sinon. */
  name: string;
  kind: MachineKind;
  model: string | null;
  units: Machine[];
};

export function groupMachines(machines: Machine[]): MachineGroup[] {
  const groups = new Map<string, MachineGroup>();
  for (const m of machines) {
    const key = m.model ? `model:${m.model}` : `solo:${m.id}`;
    const g = groups.get(key);
    if (g) g.units.push(m);
    else groups.set(key, { key, name: m.model ?? m.name, kind: m.kind, model: m.model, units: [m] });
  }
  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

export const isGroup = (g: MachineGroup) => g.units.length > 1;
