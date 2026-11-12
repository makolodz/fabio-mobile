// DONNÉES SIMULÉES : ce n'est PAS Claude. Une analyse par mots-clés imite la réponse du serveur
// pour pouvoir tester l'écran. La vraie analyse se fait côté serveur (clé API jamais dans l'appli).
import { HttpError } from '@/api/client';
import type { DictatedRule, Rule, RuleDraft } from '@/api/types';

import { mockMachines } from './data';

const ACTION_WORDS = /\b(allume|allumer|éteins|éteindre|coupe|couper|lance|lancer|démarre|démarrer|arrête|arrêter|active le relais)\b/i;

function findMachine(text: string) {
  const t = text.toLowerCase();
  if (/imprimante|3d/.test(t)) return mockMachines.find((m) => m.kind === 'printer3d');
  if (/laser|découpeuse/.test(t)) return mockMachines.find((m) => m.kind === 'laser');
  if (/cnc|fraiseuse/.test(t)) return mockMachines.find((m) => m.kind === 'cnc');
  return undefined;
}

export function mockDraft(phrase: string): RuleDraft {
  const t = phrase.trim();
  if (ACTION_WORDS.test(t)) return { status: 'refused', reason: 'action_not_allowed', simulated: true };
  if (!/préviens|prévenez|notifie|dis-moi|alerte|averti/i.test(t)) return { status: 'refused', reason: 'out_of_scope', simulated: true };
  const air = /air|particule|fumée/i.test(t);
  const machine = air ? mockMachines.find((m) => m.kind === 'laser') : findMachine(t);
  if (!machine) return { status: 'refused', reason: /machine|fraiseuse|cnc|imprimante|laser/i.test(t) ? 'unknown_machine' : 'ambiguous', simulated: true };

  let rule: Rule;
  let summary_fr: string;
  if (air) {
    const value = Number(t.match(/(\d+)/)?.[1]);
    if (!value) return { status: 'refused', reason: 'ambiguous', simulated: true };
    rule = { trigger: { type: 'air_above_threshold', machine_id: machine.id, value, unit: 'ug_m3' }, action: { type: 'notify', message: `Particules au-dessus de ${value} µg/m³.` } };
    summary_fr = `Me notifier quand les particules près de la découpeuse laser dépassent ${value} µg/m³.`;
  } else if (/terminé|fini|fin de/i.test(t)) {
    rule = { trigger: { type: 'print_finished', machine_id: machine.id }, action: { type: 'notify', message: 'Ton impression est terminée.' } };
    summary_fr = `Me notifier quand l'impression sur « ${machine.name} » est terminée.`;
  } else if (/libre/i.test(t)) {
    rule = { trigger: { type: 'machine_becomes_free', machine_id: machine.id }, action: { type: 'notify', message: `${machine.name} est libre.` } };
    summary_fr = `Me notifier quand « ${machine.name} » devient libre.`;
  } else {
    return { status: 'refused', reason: 'ambiguous', simulated: true };
  }
  return { status: 'ok', rule, summary_fr, simulated: true };
}

let counter = 1;
const store: DictatedRule[] = [];

export function mockSaveRule(rule: Rule, phrase: string, summary_fr: string): DictatedRule {
  // Le serveur revalide le schéma : action notify seulement, machine existante.
  if (rule.action.type !== 'notify') throw new HttpError(400, 'invalid_rule', 'Une règle ne peut que notifier.');
  if (!mockMachines.some((m) => m.id === rule.trigger.machine_id)) throw new HttpError(400, 'unknown_machine', 'Machine inconnue.');
  const r: DictatedRule = { id: `rule-sim-${counter++}`, source_phrase: phrase, rule, summary_fr, status: 'active' };
  store.push(r);
  return r;
}

export const mockListRules = () => store.filter((r) => r.status !== 'brouillon').map((r) => ({ ...r }));

export function mockSetRuleStatus(id: string, status: 'active' | 'desactivee') {
  const r = store.find((x) => x.id === id);
  if (!r) throw new HttpError(404, 'not_found', 'Règle introuvable.');
  r.status = status;
}

export function mockDeleteRule(id: string) {
  const i = store.findIndex((x) => x.id === id);
  if (i >= 0) store.splice(i, 1);
}
