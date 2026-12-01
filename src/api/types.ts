// Types alignés sur l'API réelle du back-office (voir backoffice/README.md et ses routes).
// JSON en camelCase.

export type Role = 'maker' | 'fabmanager';

export type Member = {
  id: string;
  email: string;
  displayName: string;
  role: Role;
};

export type MachineKind = 'printer3d' | 'laser' | 'autre';
export type MachineState = 'free' | 'running' | 'fault' | 'unknown';

export type Machine = {
  id: string;
  name: string;
  kind: MachineKind;
  /** Modèle partagé par des machines identiques (null = machine seule). */
  model: string | null;
  /** Une prise connectée pilotable est associée. */
  hasPlug: boolean;
  /** État réel du relais (null = inconnu). */
  plugOn: boolean | null;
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

// Règles dictées (S4) : schéma de docs/ia.md. L'action est toujours une notification.
export type MachineTriggerType = 'machine_becomes_free' | 'air_above_threshold' | 'machine_running_unattended';
export type RuleTriggerType = MachineTriggerType | 'reminder_at';

export type RuleTrigger =
  | { type: MachineTriggerType; machine_id: string; value?: number; unit?: 'ug_m3' | 'voc_index' | 'celsius' }
  /** Rappel daté : programmé sur le téléphone, il sonne même appli fermée. */
  | { type: 'reminder_at'; at: string };

export type Rule = {
  trigger: RuleTrigger;
  action: { type: 'notify'; message: string };
};

/** Notification envoyée par le serveur quand une règle s'est déclenchée. */
export type RuleNotification = {
  id: string;
  ruleId: string | null;
  body: string;
  sentAt: string;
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

/** Article de l'inventaire des matières premières (lecture seule dans l'appli). */
export type StockItem = {
  id: string;
  label: string;
  category: string | null;
  unit: string | null;
  quantity: number;
  alertBelow: number | null;
  low: boolean;
  updatedAt: string;
};
