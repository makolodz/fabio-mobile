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

// Règles dictées (S4) : schéma de docs/ia.md. L'action est toujours une notification.
export type RuleTriggerType =
  | 'machine_becomes_free'
  | 'print_finished'
  | 'air_above_threshold'
  | 'machine_running_unattended';

export type Rule = {
  trigger: { type: RuleTriggerType; machine_id: string; value?: number; unit?: 'ug_m3' | 'voc_index' | 'celsius' };
  action: { type: 'notify'; message: string };
};

export type RefusalReason = 'action_not_allowed' | 'unknown_machine' | 'ambiguous' | 'out_of_scope';

export type RuleDraft =
  | { status: 'ok'; rule: Rule; summary_fr: string; simulated?: boolean }
  | { status: 'refused'; reason: RefusalReason; simulated?: boolean };

export type DictatedRule = {
  id: string;
  source_phrase: string;
  rule: Rule;
  summary_fr: string;
  status: 'brouillon' | 'active' | 'desactivee';
};
