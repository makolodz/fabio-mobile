import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCommandFailed, useLive } from '@/api/live-status';
import { setPlug } from '@/api/machines';
import { listRules, notifyWhenFree, RULES_KEY } from '@/api/rules';
import type { Machine, MachineState } from '@/api/types';
import { groupMachines, isGroup } from '@/api/machine-groups';
import { GroupCard } from '@/components/group-card';
import { MachineCard, STATE_STYLE } from '@/components/machine-card';
import { Banner, EmptyState, PopButton, ScreenHeader } from '@/components/pop';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BorderWidth, BottomTabInset, MaxContentWidth, Pop, PopStyles, Radius, Spacing } from '@/constants/theme';
import { useMachines, useReservations } from '@/hooks/use-machines';
import { useSession } from '@/session/session-context';

const ORDER: MachineState[] = ['free', 'running', 'fault', 'unknown'];
const COUNT_LABEL: Record<MachineState, [string, string]> = {
  free: ['libre', 'libres'],
  running: ['en marche', 'en marche'],
  fault: ['en panne', 'en panne'],
  unknown: ['inconnue', 'inconnues'],
};

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
function fmtWhen(startIso: string, endIso: string, now: number) {
  const s = new Date(startIso);
  const today = new Date(now).toDateString() === s.toDateString();
  const tomorrow = new Date(now + 86_400_000).toDateString() === s.toDateString();
  const day = today ? 'Aujourd’hui' : tomorrow ? 'Demain' : s.toLocaleDateString('fr-FR', { weekday: 'long' });
  return `${day} · ${hhmm(startIso)}–${hhmm(endIso)}`;
}

export default function MachinesScreen() {
  const live = useLive();
  const { member, signOut } = useSession();
  const { data, isLoading, isError, error, refetch, isRefetching } = useMachines();
  const firstName = member?.displayName.split(' ')[0];

  const counts = ORDER.map((s) => ({ state: s, n: data?.filter((m) => m.state === s).length ?? 0 })).filter((c) => c.n > 0);

  const qc = useQueryClient();
  const reservations = useReservations();
  const rules = useQuery({ queryKey: RULES_KEY, queryFn: listRules });
  // Heure de référence, remise à jour quand les réservations sont rechargées.
  const [openedAt] = useState(Date.now);
  const now = Math.max(openedAt, reservations.dataUpdatedAt);

  const upcoming = (reservations.data ?? [])
    .filter((r) => Date.parse(r.endsAt) > now)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const myNext = upcoming.find((r) => r.mine);
  const nextFor = (id: string) => upcoming.find((r) => r.machineId === id);
  const watched = new Set(
    (rules.data ?? []).flatMap((r) =>
      r.status === 'active' && r.rule.trigger.type === 'machine_becomes_free' ? [r.rule.trigger.machine_id] : [],
    ),
  );
  const watch = useMutation({
    mutationFn: notifyWhenFree,
    onSuccess: () => qc.invalidateQueries({ queryKey: RULES_KEY }),
  });
  const machineName = (id: string) => data?.find((m) => m.id === id)?.name ?? 'Machine';

  // Prises (fabmanager) : ordre en cours jusqu'à ce que la prise rapporte l'état demandé.
  const isManager = member?.role === 'fabmanager';
  const failed = useCommandFailed();
  const [plugOrders, setPlugOrders] = useState<Record<string, { on: boolean; failN: number }>>({});
  const plugPending = (m: Machine): boolean | null => {
    const o = plugOrders[m.id];
    if (!o || m.plugOn === o.on) return null;
    if (failed.machineId === m.id && failed.n > o.failN) return null; // le terminal a refusé
    return o.on;
  };
  const plugCmd = useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) => setPlug(id, on),
    onMutate: ({ id, on }) => setPlugOrders((p) => ({ ...p, [id]: { on, failN: failed.n } })),
    onError: (_e, { id }) => setPlugOrders((p) => Object.fromEntries(Object.entries(p).filter(([k]) => k !== id))),
  });
  const plugFailed = data?.find((m) => m.id === failed.machineId && plugOrders[m.id] && failed.n > plugOrders[m.id].failN);
  const groups = groupMachines(data ?? []);

  const header = (
    <View style={styles.headerBlock}>
      <ScreenHeader
        eyebrow={live ? '● En direct' : 'Hors ligne'}
        eyebrowColor={live ? Pop.green : Pop.grey}
        title={firstName ? `Salut ${firstName} !` : 'Machines'}
        subtitle="L’état vient des capteurs de l’atelier, pas de ce que les gens déclarent."
        right={<PopButton label="Déconnexion" variant="ghost" small onPress={signOut} />}
      />
      {counts.length > 0 && (
        <View style={styles.summary}>
          {counts.map(({ state, n }) => (
            <View key={state} style={[styles.stat, { backgroundColor: STATE_STYLE[state].color }]}>
              <ThemedText style={styles.statN}>{n}</ThemedText>
              <ThemedText type="smallBold" style={styles.statLabel}>
                {COUNT_LABEL[state][n > 1 ? 1 : 0]}
              </ThemedText>
            </View>
          ))}
        </View>
      )}
      {myNext && (
        <Pressable onPress={() => router.navigate('/reservations')} style={[PopStyles.card, styles.next]}>
          <View style={styles.nextDate}>
            <ThemedText style={styles.nextDay}>{new Date(myNext.startsAt).getDate()}</ThemedText>
            <ThemedText type="smallBold" style={styles.nextMonth}>
              {new Date(myNext.startsAt).toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}
            </ThemedText>
          </View>
          <View style={{ flex: 1 }}>
            <ThemedText type="small" style={{ color: Pop.soft }}>
              {Date.parse(myNext.startsAt) <= now ? 'Ta réservation en cours' : 'Ta prochaine réservation'}
            </ThemedText>
            <ThemedText style={styles.nextName}>{machineName(myNext.machineId)}</ThemedText>
            <ThemedText type="smallBold" style={{ color: Pop.white }}>
              {fmtWhen(myNext.startsAt, myNext.endsAt, now)}
            </ThemedText>
          </View>
        </Pressable>
      )}
      {plugCmd.isError && <Banner tone="error" text={plugCmd.error instanceof Error ? plugCmd.error.message : 'Commande refusée.'} />}
      {plugFailed && <Banner tone="error" text={`Le terminal n’a pas pu commander la prise de ${plugFailed.name}.`} />}
      {watch.isError && <Banner tone="error" text={watch.error instanceof Error ? watch.error.message : 'Impossible de créer la règle.'} />}
      {!live && <Banner text="Connexion temps réel perdue : les états peuvent être périmés. Reconnexion en cours…" />}
      {isLoading && <ActivityIndicator color={Pop.violet} />}
      {isError && (
        <View style={{ gap: Spacing.two }}>
          <Banner tone="error" text={`Impossible de charger les machines. ${error instanceof Error ? error.message : ''}`} />
          <PopButton label="Réessayer" variant="secondary" small style={{ alignSelf: 'flex-start' }} onPress={() => refetch()} />
        </View>
      )}
    </View>
  );

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <FlatList
          data={groups}
          keyExtractor={(g) => g.key}
          renderItem={({ item: g }) => {
            if (isGroup(g)) {
              const ids = new Set(g.units.map((u) => u.id));
              return <GroupCard group={g} mine={upcoming.find((r) => r.mine && ids.has(r.machineId))} />;
            }
            const m = g.units[0];
            return (
              <MachineCard
                machine={m}
                next={nextFor(m.id)}
                now={now}
                watching={watched.has(m.id)}
                watchBusy={watch.isPending && watch.variables === m.id}
                onWatch={() => watch.mutate(m.id)}
                plug={isManager ? { pending: plugPending(m), onToggle: (on) => plugCmd.mutate({ id: m.id, on }) } : undefined}
              />
            );
          }}
          extraData={[now, watched.size, reservations.dataUpdatedAt, watch.isPending, plugOrders, failed.n]}
          ListHeaderComponent={header}
          ListEmptyComponent={!isLoading && !isError ? <EmptyState title="Aucune machine déclarée" hint="Le fabmanager les ajoute dans le back-office." /> : undefined}
          contentContainerStyle={styles.list}
          onRefresh={refetch}
          refreshing={isRefetching}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center' },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth },
  headerBlock: { gap: Spacing.three, marginBottom: Spacing.one },
  summary: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  stat: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.one + 2,
    borderWidth: 2,
    borderColor: Pop.ink,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: 4,
  },
  statN: { fontSize: 20, lineHeight: 26, fontWeight: '900', color: Pop.ink },
  statLabel: { color: Pop.ink },
  next: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three, backgroundColor: Pop.violet, marginRight: 6 },
  nextDate: {
    width: 58,
    alignItems: 'center',
    backgroundColor: Pop.yellow,
    borderWidth: BorderWidth,
    borderColor: Pop.ink,
    borderRadius: Radius.small,
    paddingVertical: 4,
    transform: [{ rotate: '-3deg' }],
  },
  nextDay: { fontWeight: '900', fontSize: 24, lineHeight: 28, color: Pop.ink },
  nextMonth: { color: Pop.ink, textTransform: 'uppercase', fontSize: 11, lineHeight: 14 },
  nextName: { fontWeight: '900', fontSize: 19, lineHeight: 24, color: Pop.white },
  list: { gap: Spacing.three, paddingHorizontal: Spacing.three, paddingBottom: BottomTabInset + Spacing.five },
});
