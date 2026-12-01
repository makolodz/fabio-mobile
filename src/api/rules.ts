import { api } from './client';
import type { DictatedRule, RuleDraft, RuleNotification } from './types';

/** Envoie la phrase au serveur, qui appelle l'IA (jamais l'appli). Retourne un brouillon À RELIRE. */
export function dictateRule(phrase: string): Promise<RuleDraft> {
  return api<RuleDraft>('/rules/dictate', { method: 'POST', body: JSON.stringify({ phrase }) });
}

/** Le maker a relu la règle en clair : brouillon -> active. */
export function confirmRule(ruleId: string): Promise<void> {
  return api<void>(`/rules/${encodeURIComponent(ruleId)}/confirm`, { method: 'POST' });
}

export const RULES_KEY = ['rules'] as const;
export const NOTIFICATIONS_KEY = ['notifications'] as const;

export function listRules(): Promise<DictatedRule[]> {
  return api<DictatedRule[]>('/rules');
}

/** Dernières notifications envoyées par mes règles. */
export function listNotifications(): Promise<RuleNotification[]> {
  return api<RuleNotification[]>('/notifications');
}

/** Raccourci sans IA : règle « préviens-moi quand cette machine est libre », active tout de suite. */
export function notifyWhenFree(machineId: string): Promise<{ id: string; created: boolean }> {
  return api('/rules', { method: 'POST', body: JSON.stringify({ machineId }) });
}

/** Désactive la règle (le serveur la garde pour l'historique). */
export function deleteRule(id: string): Promise<void> {
  return api<void>(`/rules/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
