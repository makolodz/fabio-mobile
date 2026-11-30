import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { confirmRule, deleteRule, dictateRule, listRules } from '@/api/rules';
import type { RefusalReason, RuleDraft } from '@/api/types';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Pop, PopStyles, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ensureNotificationPermission } from '@/notifications/local';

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
  const [draft, setDraft] = useState<RuleDraft | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Une règle ne fait que notifier : on demande l'autorisation ici.
  useEffect(() => {
    ensureNotificationPermission();
  }, []);

  const rules = useQuery({ queryKey: ['rules'], queryFn: listRules });
  const activeRules = (rules.data ?? []).filter((r) => r.status === 'active');
  const refresh = () => qc.invalidateQueries({ queryKey: ['rules'] });

  const analyse = useMutation({
    mutationFn: (p: string) => dictateRule(p),
    onSuccess: (d) => { setError(null); setDraft(d); },
    onError: (e: Error) => setError(e.message),
  });
  const confirm = useMutation({
    mutationFn: () => {
      if (draft?.status !== 'draft') throw new Error('Aucune règle à enregistrer.');
      return confirmRule(draft.ruleId);
    },
    onSuccess: () => { setDraft(null); setPhrase(''); setError(null); refresh(); },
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
            style={[PopStyles.input, styles.input]}
            placeholder="Préviens-moi quand…"
            placeholderTextColor={theme.textSecondary}
            value={phrase}
            onChangeText={setPhrase}
            multiline
          />
          <Pressable
            style={[PopStyles.button, (!phrase.trim() || analyse.isPending) && { opacity: 0.45 }]}
            disabled={!phrase.trim() || analyse.isPending}
            onPress={() => { setDraft(null); analyse.mutate(phrase.trim()); }}>
            {analyse.isPending ? <ActivityIndicator color={Pop.white} /> : <ThemedText style={PopStyles.buttonText}>Analyser</ThemedText>}
          </Pressable>

          {draft?.status === 'refused' && (
            <ThemedView type="backgroundElement" style={[PopStyles.card, styles.card]}>
              <ThemedText type="smallBold">Règle refusée</ThemedText>
              <ThemedText>{REFUSALS[draft.reason]}</ThemedText>
            </ThemedView>
          )}
          {draft?.status === 'draft' && (
            <ThemedView type="backgroundElement" style={[PopStyles.card, styles.card]}>
              <ThemedText type="smallBold">À relire avant d’activer</ThemedText>
              <ThemedText>{draft.description}</ThemedText>
              <View style={styles.row}>
                <Pressable style={[PopStyles.button, styles.flex, confirm.isPending && { opacity: 0.45 }]} disabled={confirm.isPending} onPress={() => confirm.mutate()}>
                  <ThemedText style={PopStyles.buttonText}>Activer</ThemedText>
                </Pressable>
                <Pressable style={[PopStyles.button, PopStyles.buttonSecondary, styles.flex]} onPress={() => setDraft(null)}>
                  <ThemedText style={PopStyles.buttonSecondaryText}>Annuler</ThemedText>
                </Pressable>
              </View>
            </ThemedView>
          )}
          {error && <ThemedText type="small" style={PopStyles.error}>{error}</ThemedText>}

          <ThemedText type="subtitle" style={styles.sub}>Mes règles</ThemedText>
          {rules.isError && (
            <ThemedText type="small" style={PopStyles.error}>
              {rules.error instanceof Error ? rules.error.message : 'Impossible de charger les règles.'}
            </ThemedText>
          )}
          {activeRules.length === 0 && !rules.isLoading && <ThemedText themeColor="textSecondary">Aucune règle.</ThemedText>}
          {activeRules.map((r) => (
            <ThemedView key={r.id} type="backgroundElement" style={styles.card}>
              <ThemedText>« {r.sourcePhrase} »</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Notification : {r.rule.action.message}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">Active · notification seulement</ThemedText>
              <Pressable onPress={() => remove.mutate(r.id)} disabled={remove.isPending}>
                <ThemedText type="link">Supprimer</ThemedText>
              </Pressable>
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
  input: { padding: Spacing.three, fontSize: 16, minHeight: 80, textAlignVertical: 'top' },
  card: { padding: Spacing.three, gap: Spacing.two, marginRight: 6, marginBottom: 6 },
  row: { flexDirection: 'row', gap: Spacing.three },
  flex: { flex: 1 },
  sub: { fontSize: 24, lineHeight: 30 },
});
