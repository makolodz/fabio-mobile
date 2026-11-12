import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { deleteRule, draftRule, listRules, saveRule, setRuleStatus } from '@/api/rules';
import type { RefusalReason, RuleDraft } from '@/api/types';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const REFUSALS: Record<RefusalReason, string> = {
  action_not_allowed: 'Une règle ne peut que te notifier : elle ne peut pas allumer, éteindre ou lancer une machine.',
  unknown_machine: 'Je ne trouve pas cette machine.',
  ambiguous: 'La phrase n’est pas assez précise (quelle machine ? quelle condition ?).',
  out_of_scope: 'Je ne sais créer que des règles de notification sur les machines.',
};

export default function RulesScreen() {
  const theme = useTheme();
  const qc = useQueryClient();
  const [phrase, setPhrase] = useState('');
  const [draft, setDraft] = useState<{ phrase: string; result: RuleDraft } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rules = useQuery({ queryKey: ['rules'], queryFn: listRules });
  const refresh = () => qc.invalidateQueries({ queryKey: ['rules'] });

  const analyse = useMutation({
    mutationFn: (p: string) => draftRule(p).then((result) => ({ phrase: p, result })),
    onSuccess: (d) => { setError(null); setDraft(d); },
    onError: (e: Error) => setError(e.message),
  });
  const confirm = useMutation({
    mutationFn: () => {
      if (draft?.result.status !== 'ok') throw new Error('Aucune règle à enregistrer.');
      return saveRule(draft.result.rule, draft.phrase, draft.result.summary_fr);
    },
    onSuccess: () => { setDraft(null); setPhrase(''); setError(null); refresh(); },
    onError: (e: Error) => setError(e.message),
  });
  const toggle = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'active' | 'desactivee' }) => setRuleStatus(id, status),
    onSuccess: refresh,
    onError: (e: Error) => setError(e.message),
  });
  const remove = useMutation({ mutationFn: deleteRule, onSuccess: refresh, onError: (e: Error) => setError(e.message) });

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ThemedText type="title" style={styles.title}>Règles</ThemedText>
          <ThemedText themeColor="textSecondary">
            Écris ou dicte (micro du clavier) une règle, par exemple « Préviens-moi quand l’imprimante est libre ». Une règle ne fait que te notifier.
          </ThemedText>

          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
            placeholder="Préviens-moi quand…"
            placeholderTextColor={theme.textSecondary}
            value={phrase}
            onChangeText={setPhrase}
            multiline
          />
          <Pressable
            style={[styles.button, (!phrase.trim() || analyse.isPending) && { opacity: 0.45 }]}
            disabled={!phrase.trim() || analyse.isPending}
            onPress={() => { setDraft(null); analyse.mutate(phrase.trim()); }}>
            {analyse.isPending ? <ActivityIndicator color="#fff" /> : <ThemedText style={styles.buttonText}>Analyser</ThemedText>}
          </Pressable>

          {draft?.result.status === 'refused' && (
            <ThemedView type="backgroundElement" style={styles.card}>
              <ThemedText type="smallBold">Règle refusée</ThemedText>
              <ThemedText>{REFUSALS[draft.result.reason]}</ThemedText>
            </ThemedView>
          )}
          {draft?.result.status === 'ok' && (
            <ThemedView type="backgroundElement" style={styles.card}>
              <ThemedText type="smallBold">À relire avant d’activer</ThemedText>
              <ThemedText>{draft.result.summary_fr}</ThemedText>
              {draft.result.simulated && (
                <ThemedText type="small" style={styles.sim}>Analyse simulée (mots-clés, pas Claude)</ThemedText>
              )}
              <View style={styles.row}>
                <Pressable style={[styles.button, styles.flex, confirm.isPending && { opacity: 0.45 }]} disabled={confirm.isPending} onPress={() => confirm.mutate()}>
                  <ThemedText style={styles.buttonText}>Activer</ThemedText>
                </Pressable>
                <Pressable style={[styles.button, styles.flex, { backgroundColor: theme.backgroundSelected }]} onPress={() => setDraft(null)}>
                  <ThemedText>Annuler</ThemedText>
                </Pressable>
              </View>
            </ThemedView>
          )}
          {error && <ThemedText type="small" style={styles.error}>{error}</ThemedText>}

          <ThemedText type="subtitle" style={styles.sub}>Mes règles</ThemedText>
          {rules.data?.length === 0 && <ThemedText themeColor="textSecondary">Aucune règle.</ThemedText>}
          {rules.data?.map((r) => (
            <ThemedView key={r.id} type="backgroundElement" style={styles.card}>
              <ThemedText>{r.summary_fr}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {r.status === 'active' ? 'Active' : 'Désactivée'} · notification seulement
              </ThemedText>
              <View style={styles.row}>
                <Pressable onPress={() => toggle.mutate({ id: r.id, status: r.status === 'active' ? 'desactivee' : 'active' })}>
                  <ThemedText type="link">{r.status === 'active' ? 'Désactiver' : 'Activer'}</ThemedText>
                </Pressable>
                <Pressable onPress={() => remove.mutate(r.id)}>
                  <ThemedText type="link">Supprimer</ThemedText>
                </Pressable>
              </View>
            </ThemedView>
          ))}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center' },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth },
  content: { paddingHorizontal: Spacing.three, gap: Spacing.three, paddingBottom: BottomTabInset + Spacing.four },
  title: { fontSize: 36, lineHeight: 40, paddingTop: Spacing.three },
  input: { borderRadius: Spacing.two, padding: Spacing.three, fontSize: 16, minHeight: 80, textAlignVertical: 'top' },
  button: { backgroundColor: '#2F6FDE', borderRadius: Spacing.two, padding: Spacing.three, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontWeight: '600' },
  card: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  row: { flexDirection: 'row', gap: Spacing.three },
  flex: { flex: 1 },
  sub: { fontSize: 24, lineHeight: 30 },
  sim: { color: '#B97700' },
  error: { color: '#D64545' },
});
