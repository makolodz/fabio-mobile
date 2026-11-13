// Types alignés sur l'API réelle du back-office (voir backoffice/README.md et ses routes).
// JSON en camelCase.

export type Role = 'maker' | 'fabmanager';

export type Member = {
  id: string;
  email: string;
  displayName: string;
  role: Role;
};

export type MachineKind = 'printer3d' | 'laser' | 'cnc' | 'autre';
export type MachineState = 'free' | 'running' | 'fault' | 'unknown';

export type Machine = {
  id: string;
  name: string;
  kind: MachineKind;
  remoteStartAllowed: boolean;
  /** « unknown » est décidé par le serveur (plus de mesure récente). */
  state: MachineState;
  powerW: number | null;
  /** Heure de la dernière mesure (null si jamais reçue). */
  stateAt: string | null;
  /** Vrai si la valeur vient du simulateur : à signaler à l'écran. */
  simulated: boolean;
};

export type Reservation = {
  id: string;
  machineId: string;
  startsAt: string;
  endsAt: string;
  mine: boolean;
  /** Renseigné seulement pour les réservations du membre (ou si fabmanager). */
  memberName: string | null;
};

export type PrintJobStatus = 'queued' | 'printing' | 'finished' | 'failed' | 'cancelled';

export type PrintJob = {
  id: string;
  machineId: string;
  memberId: string;
  reservationId: string | null;
  status: PrintJobStatus;
  progressPct: number | null;
  /** Vrai si l'avancement est simulé : à signaler à l'écran. */
  simulated: boolean;
  startedAt: string | null;
  endedAt: string | null;
};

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
  | { status: 'draft'; ruleId: string; rule: Rule; description: string }
  | { status: 'refused'; reason: RefusalReason };

export type DictatedRule = {
  id: string;
  sourcePhrase: string;
  rule: Rule;
  status: 'draft' | 'active';
};
