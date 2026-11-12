import { mockDeleteRule, mockDraft, mockListRules, mockSaveRule, mockSetRuleStatus } from '@/mocks/rules';

import { api } from './client';
import { USE_MOCKS } from './config';
import type { DictatedRule, Rule, RuleDraft } from './types';

/** Envoie la phrase au serveur, qui appelle Claude (jamais l'appli). Retourne une règle À RELIRE. */
export async function draftRule(phrase: string): Promise<RuleDraft> {
  if (USE_MOCKS) return mockDraft(phrase);
  return api<RuleDraft>('/rules/draft', { method: 'POST', body: JSON.stringify({ phrase }) });
}

export async function saveRule(rule: Rule, phrase: string, summaryFr: string): Promise<DictatedRule> {
  if (USE_MOCKS) return mockSaveRule(rule, phrase, summaryFr);
  return api<DictatedRule>('/rules', { method: 'POST', body: JSON.stringify({ rule }) });
}

export async function listRules(): Promise<DictatedRule[]> {
  if (USE_MOCKS) return mockListRules();
  return api<DictatedRule[]>('/rules');
}

export async function setRuleStatus(id: string, status: 'active' | 'desactivee'): Promise<void> {
  if (USE_MOCKS) return mockSetRuleStatus(id, status);
  return api<void>(`/rules/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }) });
}

export async function deleteRule(id: string): Promise<void> {
  if (USE_MOCKS) return mockDeleteRule(id);
  return api<void>(`/rules/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
