import { api } from './client';
import type { DictatedRule, RuleDraft } from './types';

/** Envoie la phrase au serveur, qui appelle Claude (jamais l'appli). Retourne un brouillon À RELIRE. */
export function dictateRule(phrase: string): Promise<RuleDraft> {
  return api<RuleDraft>('/rules/dictate', { method: 'POST', body: JSON.stringify({ phrase }) });
}

/** Le maker a relu la règle en clair : brouillon -> active. */
export function confirmRule(ruleId: string): Promise<void> {
  return api<void>(`/rules/${encodeURIComponent(ruleId)}/confirm`, { method: 'POST' });
}

export function listRules(): Promise<DictatedRule[]> {
  return api<DictatedRule[]>('/rules');
}

/** Désactive la règle (le serveur la garde pour l'historique). */
export function deleteRule(id: string): Promise<void> {
  return api<void>(`/rules/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
