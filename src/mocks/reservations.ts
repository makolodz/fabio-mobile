// DONNÉES SIMULÉES : stockage en mémoire, perdu au rechargement.
// Reproduit les règles attendues du serveur (chevauchement refusé, annulation de la sienne seulement).
import { HttpError } from '@/api/client';
import type { Reservation } from '@/api/types';

const HOUR = 3600_000;

function atHour(dayOffset: number, hour: number) {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
}

let counter = 1;
const store: Reservation[] = [
  { id: 'r-seed-1', machine_id: 'printer-1', starts_at: new Date(atHour(0, 14)).toISOString(), ends_at: new Date(atHour(0, 16)).toISOString(), status: 'active', mine: false },
  { id: 'r-seed-2', machine_id: 'laser-1', starts_at: new Date(atHour(1, 10)).toISOString(), ends_at: new Date(atHour(1, 11)).toISOString(), status: 'active', mine: false },
];

const active = () => store.filter((r) => r.status === 'active');

export function mockList(machineId: string): Reservation[] {
  return active().filter((r) => r.machine_id === machineId);
}

export function mockMine(): Reservation[] {
  return active().filter((r) => r.mine);
}

export function mockCreate(machineId: string, startsAt: string, endsAt: string): Reservation {
  const s = Date.parse(startsAt);
  const e = Date.parse(endsAt);
  if (!(e > s)) throw new HttpError(400, 'invalid', 'Le créneau est invalide.');
  if (active().some((r) => r.machine_id === machineId && s < Date.parse(r.ends_at) && e > Date.parse(r.starts_at))) {
    throw new HttpError(409, 'overlap', 'Ce créneau chevauche une autre réservation.');
  }
  const r: Reservation = { id: `r-sim-${counter++}`, machine_id: machineId, starts_at: startsAt, ends_at: endsAt, status: 'active', mine: true };
  store.push(r);
  return r;
}

export function mockCancel(id: string) {
  const r = store.find((x) => x.id === id);
  if (!r) throw new HttpError(404, 'not_found', 'Réservation introuvable.');
  if (!r.mine) throw new HttpError(403, 'forbidden', 'Tu ne peux annuler que tes réservations.');
  r.status = 'cancelled';
}

export { HOUR };
