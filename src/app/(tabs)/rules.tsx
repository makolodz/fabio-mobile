import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { confirmRule, deleteRule, dictateRule, listNotifications, listRules, NOTIFICATIONS_KEY, RULES_KEY } from '@/api/rules';
import type { DictatedRule, RefusalReason, RuleDraft, RuleTriggerType } from '@/api/types';
import { Banner, EmptyState, PopButton, ScreenHeader, SectionTitle, Tag } from '@/components/pop';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BorderWidth, BottomTabInset, MaxContentWidth, Pop, PopStyles, Radius, Spacing } from '@/constants/theme';
import { useMachines } from '@/hooks/use-machines';
import { useTheme } from '@/hooks/use-theme';
import { ensureNotificationPermission } from '@/notifications/local';

const EXAMPLES = [
  'Préviens-moi quand la laser est libre',
  'Rappelle-moi demain à 12 h de lancer une impression',
  'Alerte-moi si l’air près de la laser dépasse 50 µg/m³',
  'Préviens-moi si l’imprimante tourne sans personne',
];

const REFUSALS: Record<RefusalReason, { title: string; text: string }> = {
  action_not_allowed: {
    title: 'Je ne commande pas les machines',
    text: 'Une règle peut te prévenir, mais jamais allumer, éteindre ou lancer une machine. Demande plutôt un rappel pour le faire toi-même.',
  },
  unknown_machine: { title: 'Machine introuvable', text: 'Je ne connais pas cette machine. Utilise le nom affiché dans l’onglet Machines.' },
  ambiguous: {
    title: 'Pas assez précis',
    text: 'Précise la machine et la condition, ou pour un rappel le jour et l’heure (dans les 90 prochains jours).',
  },
  out_of_scope: { title: 'Hors de mon rayon', text: 'Je sais te prévenir sur les machines du fablab, ou te faire un rappel à une date précise.' },
};

const TYPE_TAG: Record<RuleTriggerType, { label: string; color: string }> = {
  reminder_at: { label: 'Rappel', color: Pop.yellow },
  machine_becomes_free: { label: 'Machine libre', color: Pop.green },
  air_above_threshold: { label: 'Qualité de l’air', color: Pop.blue },
  machine_running_unattended: { label: 'Sans surveillance', color: Pop.pink },
};

const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function RulesScreen() {
  const theme = useTheme();
  const qc = useQueryClient();
  const machines = useMachines().data ?? [];
  const [phrase, setPhrase] = useState('');
  const [draft, setDraft] = useState<RuleDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  // Heure d'ouverture de l'écran : suffit pour marquer un rappel « passé ».
  const [openedAt] = useState(Date.now);

  // Une règle ne fait que notifier : on demande l'autorisation ici.
  useEffect(() => {
    ensureNotificationPermission();
  }, []);

  const rules = useQuery({ queryKey: RULES_KEY, queryFn: listRules });
  const notifications = useQuery({ queryKey: NOTIFICATIONS_KEY, queryFn: listNotifications });
  const activeRules = (rules.data ?? []).filter((r) => r.status === 'active');
  const refresh = () => qc.invalidateQueries({ queryKey: RULES_KEY });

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
    onSuccess: () => { setDraft(null); setPhrase(''); setError(null); setSaved(true); refresh(); },
    onError: (e: Error) => setError(e.message),
  });
  const remove = useMutation({ mutationFn: deleteRule, onSuccess: refresh, onError: (e: Error) => setError(e.message) });

  const machineName = (id: string) => machines.find((m) => m.id === id)?.name ?? 'Machine';
  function detail(r: DictatedRule) {
    const t = r.rule.trigger;
    if (t.type === 'reminder_at') {
      return Date.parse(t.at) < openedAt ? `Passé · ${fmtDateTime(t.at)}` : fmtDateTime(t.at);
    }
    return machineName(t.machine_id);
  }

  const pick = (text: string) => { setPhrase(text); setDraft(null); setSaved(false); };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ScreenHeader
            eyebrow="Assistant"
            eyebrowColor={Pop.blue}
            title="Règles"
            subtitle="Dis-moi quand te prévenir. Je ne fais que t’envoyer une notification, jamais commander une machine."
          />

          <View style={[PopStyles.card, styles.composer]}>
            <TextInput
              style={styles.input}
              placeholder="Préviens-moi quand… / Rappelle-moi…"
              placeholderTextColor={theme.textSecondary}
              value={phrase}
              onChangeText={(t) => { setPhrase(t); setSaved(false); }}
              multiline
            />
            <ThemedText type="small" themeColor="textSecondary">Astuce : le micro du clavier marche aussi.</ThemedText>
            <PopButton
              label="Analyser"
              busy={analyse.isPending}
              disabled={!phrase.trim()}
              onPress={() => { setDraft(null); setSaved(false); analyse.mutate(phrase.trim()); }}
            />
          </View>

          {!draft && !phrase && (
            <View style={styles.examples}>
              <ThemedText type="smallBold">Essaie par exemple</ThemedText>
              {EXAMPLES.map((e) => (
                <Pressable key={e} onPress={() => pick(e)} style={({ pressed }) => [styles.example, pressed && { backgroundColor: Pop.soft }]}>
                  <ThemedText type="small" style={{ flex: 1 }}>{e}</ThemedText>
                  <ThemedText style={styles.arrow}>→</ThemedText>
                </Pressable>
              ))}
            </View>
          )}

          {draft?.status === 'refused' && (
            <View style={[PopStyles.card, styles.result]}>
              <View style={[styles.resultHead, { backgroundColor: Pop.pink }]}>
                <ThemedText style={styles.resultHeadText}>{REFUSALS[draft.reason].title}</ThemedText>
              </View>
              <View style={styles.resultBody}>
                <ThemedText>{REFUSALS[draft.reason].text}</ThemedText>
                <ThemedText type="smallBold" style={{ marginTop: Spacing.one }}>Ce que je sais faire</ThemedText>
                {EXAMPLES.slice(0, 2).map((e) => (
                  <Pressable key={e} onPress={() => pick(e)}>
                    <ThemedText type="link">{e}</ThemedText>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
          {draft?.status === 'draft' && (
            <View style={[PopStyles.card, styles.result]}>
              <View style={[styles.resultHead, { backgroundColor: Pop.violet }]}>
                <ThemedText style={[styles.resultHeadText, { color: Pop.white }]}>À relire avant d’activer</ThemedText>
                <Tag label={TYPE_TAG[draft.rule.trigger.type].label} color={TYPE_TAG[draft.rule.trigger.type].color} small />
              </View>
              <View style={styles.resultBody}>
                <ThemedText>{draft.description}</ThemedText>
                <View style={styles.row}>
                  <PopButton label="Activer" style={styles.flex} busy={confirm.isPending} onPress={() => confirm.mutate()} />
                  <PopButton label="Annuler" variant="secondary" style={styles.flex} onPress={() => setDraft(null)} />
                </View>
              </View>
            </View>
          )}
          {saved && <Banner tone="ok" text="Règle activée. Tu seras prévenu sur ce téléphone." />}
          {error && <Banner tone="error" text={error} />}

          <SectionTitle count={activeRules.length}>Mes règles</SectionTitle>
          {rules.isError && (
            <Banner tone="error" text={rules.error instanceof Error ? rules.error.message : 'Impossible de charger les règles.'} />
          )}
          {activeRules.length === 0 && !rules.isLoading && (
            <EmptyState title="Aucune règle pour l’instant" hint="Écris une phrase plus haut ou touche un exemple." />
          )}
          {activeRules.map((r) => {
            const tag = TYPE_TAG[r.rule.trigger.type];
            return (
              <View key={r.id} style={[PopStyles.card, styles.ruleCard]}>
                <View style={[styles.ruleStripe, { backgroundColor: tag.color }]} />
                <View style={styles.ruleBody}>
                  <View style={styles.ruleTop}>
                    <Tag label={tag.label} color={tag.color} small />
                    <ThemedText type="small" themeColor="textSecondary" style={styles.ruleDetail} numberOfLines={1}>
                      {detail(r)}
                    </ThemedText>
                  </View>
                  <ThemedText style={styles.ruleMessage}>{r.rule.action.message}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                    « {r.sourcePhrase} »
                  </ThemedText>
                  <PopButton label="Supprimer" variant="ghost" small style={styles.delete} disabled={remove.isPending} onPress={() => remove.mutate(r.id)} />
                </View>
              </View>
            );
          })}

          {(notifications.data?.length ?? 0) > 0 && (
            <>
              <SectionTitle>Dernières notifications</SectionTitle>
              <View style={[PopStyles.card, styles.feed]}>
                {notifications.data!.slice(0, 8).map((n, i) => (
                  <View key={n.id} style={[styles.feedRow, i > 0 && styles.feedSep]}>
                    <View style={styles.dot} />
                    <View style={styles.flex}>
                      <ThemedText type="smallBold">{n.body}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">{fmtDateTime(n.sentAt)}</ThemedText>
                    </View>
                  </View>
                ))}
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center' },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth },
  content: { paddingHorizontal: Spacing.three, gap: Spacing.three, paddingBottom: BottomTabInset + Spacing.five },
  composer: { padding: Spacing.three, gap: Spacing.two, marginRight: 6 },
  input: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
    color: Pop.ink,
    minHeight: 84,
    textAlignVertical: 'top',
    backgroundColor: Pop.bg,
    borderRadius: Radius.input,
    borderWidth: 2,
    borderColor: Pop.ink,
    padding: Spacing.three,
  },
  examples: { gap: Spacing.two },
  example: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: 2,
    borderColor: Pop.ink,
    borderRadius: Radius.input,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    backgroundColor: Pop.white,
  },
  arrow: { fontWeight: '900', color: Pop.violet, fontSize: 18 },
  result: { overflow: 'hidden', marginRight: 6 },
  resultHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderBottomWidth: BorderWidth,
    borderBottomColor: Pop.ink,
  },
  resultHeadText: { fontWeight: '900', fontSize: 16, color: Pop.ink, flexShrink: 1 },
  resultBody: { padding: Spacing.three, gap: Spacing.two },
  row: { flexDirection: 'row', gap: Spacing.three, marginTop: Spacing.one },
  flex: { flex: 1 },
  ruleCard: { flexDirection: 'row', overflow: 'hidden', marginRight: 6 },
  ruleStripe: { width: 14, borderRightWidth: BorderWidth, borderRightColor: Pop.ink },
  ruleBody: { flex: 1, padding: Spacing.three, gap: Spacing.one + 2 },
  ruleTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  ruleDetail: { flexShrink: 1 },
  ruleMessage: { fontSize: 18, lineHeight: 24, fontWeight: '800' },
  delete: { alignSelf: 'flex-start', marginTop: Spacing.one },
  feed: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.one, marginRight: 6 },
  feedRow: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center', paddingVertical: Spacing.two + 2 },
  feedSep: { borderTopWidth: 2, borderTopColor: Pop.soft },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: Pop.violet, borderWidth: 2, borderColor: Pop.ink },
});
