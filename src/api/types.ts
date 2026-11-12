// Types alignés sur le contrat d'API (PROPOSITION v0, non implémenté côté serveur).
// Voir le contrat dans les notes partagées et docs/donnees-mqtt.md.

export type Role = 'maker' | 'fabmanager';

export type Member = {
  id: string;
  email: string;
  display_name: string;
  role: Role;
};

export type MachineKind = 'printer3d' | 'laser' | 'cnc' | 'autre';
export type MachineState = 'free' | 'running' | 'fault' | 'unknown';

export type Machine = {
  id: string;
  name: string;
  kind: MachineKind;
  remote_start_allowed: boolean;
  state: MachineState;
  power_w: number | null;
  /** Heure de la dernière mesure (null si jamais reçue). */
  state_at: string | null;
};

export type Reservation = {
  id: string;
  machine_id: string;
  starts_at: string;
  ends_at: string;
  status: 'active' | 'cancelled';
  mine: boolean;
};

export type PrintJob = {
  id: string;
  machine_id: string;
  status: 'pending' | 'running' | 'finished' | 'failed';
  progress_pct: number | null;
  /** Vrai si l'avancement est simulé : à signaler à l'écran. */
  simulated: boolean;
  started_at: string | null;
  ended_at: string | null;
};

export type ApiError = { error: { code: string; message: string } };
