import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { cancelReservation, createReservation, listReservations } from '@/api/reservations';
import { STATE_STYLE } from '@/components/machine-card';
import { Banner, EmptyState, PopButton, ScreenHeader, SectionTitle } from '@/components/pop';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BorderWidth, BottomTabInset, MaxContentWidth, Pop, PopStyles, Radius, Shadow, Spacing } from '@/constants/theme';
import { RESERVATIONS_KEY, useMachines } from '@/hooks/use-machines';
import { groupMachines, isGroup } from '@/api/machine-groups';

const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17];
const DAYS = [0, 1, 2];

type SlotStatus = 'free' | 'taken' | 'mine' | 'past';

const SLOT: Record<SlotStatus, { bg: string; label: string }> = {
  free: { bg: Pop.white, label: 'Libre' },
  mine: { bg: Pop.green, label: 'À moi' },
  taken: { bg: Pop.soft, label: 'Pris' },
  past: { bg: Pop.bg, label: 'Passé' },
};

function slotStart(dayOffset: number, hour: number) {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, 0, 0, 0);
  return d;
}

/** Lu seulement dans des gestionnaires d'événements, jamais pendant le rendu. */
const currentTime = () => Date.now();
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const dayName = (offset: number) =>
  offset === 0 ? 'Aujourd’hui' : offset === 1 ? 'Demain' : capitalize(slotStart(offset, 0).toLocaleDateString('fr-FR', { weekday: 'long' }));
const dayDate = (offset: number) => slotStart(offset, 0).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const hhmm = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

export default function ReservationsScreen() {
  const qc = useQueryClient();
  const machines = useMachines().data ?? [];
  const groups = groupMachines(machines);
  const [groupKey, setGroupKey] = useState<string | null>(null);
  const [day, setDay] = useState(0);
  const [message, setMessage] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null);
  const group = groups.find((g) => g.key === groupKey) ?? groups[0];
  const unitIds = new Set(group?.units.map((u) => u.id) ?? []);
  // Heure de référence pour griser les créneaux passés, remise à jour à chaque rechargement.
  const [now, setNow] = useState(Date.now);

  // Toutes les réservations à venir : sert aux créneaux du groupe choisi et à « Mes réservations ».
  const all = useQuery({ queryKey: RESERVATIONS_KEY, queryFn: () => listReservations() });
  const slots = all.data?.filter((r) => unitIds.has(r.machineId));
  const mine = all.data?.filter((r) => r.mine);

  const refresh = () => { setNow(currentTime()); qc.invalidateQueries({ queryKey: ['reservations'] }); };
  const create = useMutation({
    mutationFn: (start: Date) => {
      if (!group) throw new Error('Aucune machine.');
      // Groupe de machines identiques : le serveur choisit une unité libre.
      const target = isGroup(group) && group.model ? { model: group.model } : { machineId: group.units[0].id };
      return createReservation(target, start.toISOString(), new Date(start.getTime() + 3600_000).toISOString());
    },
    onSuccess: (r) => {
      setMessage({ text: group && isGroup(group) ? `Réservé : ${r.machineName}.` : 'Réservation enregistrée.', tone: 'ok' });
      refresh();
    },
    onError: (e: Error) => { setMessage({ text: e.message, tone: 'error' }); refresh(); },
  });
  const cancel = useMutation({
    mutationFn: cancelReservation,
    onSuccess: () => { setMessage({ text: 'Réservation annulée.', tone: 'ok' }); refresh(); },
    onError: (e: Error) => setMessage({ text: e.message, tone: 'error' }),
  });

  /** État d'un créneau pour le groupe choisi, et nombre d'unités encore libres. */
  function slotStatus(start: Date): { status: SlotStatus; free: number } {
    // L'heure en cours reste réservable (le serveur refuse seulement un créneau déjà terminé).
    if (start.getTime() + 3600_000 <= now) return { status: 'past', free: 0 };
    const end = start.getTime() + 3600_000;
    const hits = slots?.filter((r) => start.getTime() < Date.parse(r.endsAt) && end > Date.parse(r.startsAt)) ?? [];
    if (hits.some((r) => r.mine)) return { status: 'mine', free: 0 };
    const busy = new Set(hits.map((r) => r.machineId));
    const free = (group?.units ?? []).filter((u) => !busy.has(u.id)).length;
    return { status: free > 0 ? 'free' : 'taken', free };
  }

  const machineName = (id: string) => machines.find((m) => m.id === id)?.name ?? 'Machine';

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <ScreenHeader eyebrow="Créneaux d’une heure" eyebrowColor={Pop.yellow} title="Réserver" subtitle="Choisis une machine, un jour, puis touche un créneau libre. Pour des machines identiques, Fabio te donne celle qui est libre." />

          <ThemedText type="smallBold">Machine</ThemedText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
            {groups.map((g) => {
              const active = g.key === group?.key;
              const freeNow = g.units.filter((u) => u.state === 'free').length;
              const dot = isGroup(g) ? (freeNow > 0 ? Pop.green : Pop.yellow) : STATE_STYLE[g.units[0].state].color;
              const sub = isGroup(g) ? `${g.units.length} machines · ${freeNow} libre${freeNow > 1 ? 's' : ''}` : STATE_STYLE[g.units[0].state].label;
              return (
                <Pressable key={g.key} onPress={() => setGroupKey(g.key)} style={[styles.machine, active && styles.machineActive]}>
                  <View style={[styles.machineDot, { backgroundColor: dot }]} />
                  <View>
                    <ThemedText style={[styles.machineName, active && { color: Pop.white }]}>
                      {g.name}{isGroup(g) ? ` ×${g.units.length}` : ''}
                    </ThemedText>
                    <ThemedText type="small" style={{ color: active ? Pop.soft : Pop.muted }}>{sub}</ThemedText>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.days}>
            {DAYS.map((d) => {
              const active = d === day;
              return (
                <Pressable key={d} onPress={() => { setDay(d); setNow(currentTime()); }} style={[styles.day, active && styles.dayActive]}>
                  <ThemedText type="smallBold" style={{ color: active ? Pop.white : Pop.ink }} numberOfLines={1}>
                    {dayName(d)}
                  </ThemedText>
                  <ThemedText type="small" style={{ color: active ? Pop.soft : Pop.muted }}>{dayDate(d)}</ThemedText>
                </Pressable>
              );
            })}
          </View>

          <View style={[PopStyles.card, styles.gridCard]}>
            <View style={styles.grid}>
              {HOURS.map((h) => {
                const start = slotStart(day, h);
                const { status, free } = slotStatus(start);
                const total = group?.units.length ?? 1;
                const disabled = status !== 'free' || create.isPending;
                return (
                  <Pressable
                    key={h}
                    disabled={disabled}
                    onPress={() => create.mutate(start)}
                    style={({ pressed }) => [
                      styles.slot,
                      { backgroundColor: SLOT[status].bg },
                      status === 'free' && styles.slotFree,
                      status === 'past' && styles.slotPast,
                      pressed && styles.slotPressed,
                    ]}>
                    <ThemedText style={[styles.slotHour, status === 'past' && { color: Pop.grey }]}>{`${h}h`}</ThemedText>
                    <ThemedText type="small" style={{ color: status === 'past' ? Pop.grey : status === 'free' ? Pop.violet : Pop.ink }}>
                      {status === 'free' && total > 1 ? `${free}/${total} libres` : SLOT[status].label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.legend}>
              {(['free', 'mine', 'taken'] as const).map((s) => (
                <View key={s} style={styles.legendItem}>
                  <View style={[styles.legendSwatch, { backgroundColor: SLOT[s].bg }]} />
                  <ThemedText type="small" themeColor="textSecondary">{SLOT[s].label}</ThemedText>
                </View>
              ))}
            </View>
          </View>

          {all.isError && <Banner tone="error" text={all.error instanceof Error ? all.error.message : 'Impossible de charger les réservations.'} />}
          {message && <Banner tone={message.tone} text={message.text} />}

          <SectionTitle count={mine?.length ?? 0}>Mes réservations</SectionTitle>
          {mine?.length === 0 && <EmptyState title="Rien de prévu" hint="Touche un créneau libre pour réserver." />}
          {mine?.map((r) => {
            const s = new Date(r.startsAt);
            return (
              <View key={r.id} style={[PopStyles.card, styles.mineRow]}>
                <View style={styles.dateBlock}>
                  <ThemedText style={styles.dateDay}>{s.getDate()}</ThemedText>
                  <ThemedText type="smallBold" style={styles.dateMonth}>
                    {s.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}
                  </ThemedText>
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText style={styles.mineName}>{machineName(r.machineId)}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {capitalize(s.toLocaleDateString('fr-FR', { weekday: 'long' }))} · {hhmm(s)}–{hhmm(new Date(r.endsAt))}
                  </ThemedText>
                  <PopButton label="Annuler" variant="ghost" small style={styles.cancel} disabled={cancel.isPending} onPress={() => cancel.mutate(r.id)} />
                </View>
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center' },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth },
  content: { paddingHorizontal: Spacing.three, gap: Spacing.three, paddingBottom: BottomTabInset + Spacing.five },
  hRow: { gap: Spacing.two, paddingRight: 6, paddingBottom: 6 },
  machine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: BorderWidth,
    borderColor: Pop.ink,
    borderRadius: Radius.input,
    backgroundColor: Pop.white,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  machineActive: { backgroundColor: Pop.violet, boxShadow: Shadow.small },
  machineDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: Pop.ink },
  machineName: { fontWeight: '900', fontSize: 16, lineHeight: 20, color: Pop.ink },
  days: { flexDirection: 'row', gap: Spacing.two },
  day: {
    flex: 1,
    borderWidth: BorderWidth,
    borderColor: Pop.ink,
    borderRadius: Radius.input,
    backgroundColor: Pop.white,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    alignItems: 'center',
  },
  dayActive: { backgroundColor: Pop.ink },
  gridCard: { padding: Spacing.three, gap: Spacing.three, marginRight: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, justifyContent: 'space-between' },
  slot: {
    width: '31.5%',
    borderWidth: 2,
    borderColor: Pop.ink,
    borderRadius: Radius.small,
    paddingVertical: Spacing.two + 2,
    alignItems: 'center',
  },
  slotFree: { boxShadow: '2px 2px 0 #1b1535' },
  slotPast: { borderColor: Pop.grey, borderStyle: 'dashed' },
  slotPressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: 'none' },
  slotHour: { fontWeight: '900', fontSize: 18, lineHeight: 22, color: Pop.ink },
  legend: { flexDirection: 'row', gap: Spacing.three, justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one + 2 },
  legendSwatch: { width: 14, height: 14, borderRadius: 4, borderWidth: 2, borderColor: Pop.ink },
  mineRow: { flexDirection: 'row', alignItems: 'flex-start', padding: Spacing.three, gap: Spacing.three, marginRight: 6 },
  dateBlock: {
    width: 56,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Pop.ink,
    borderRadius: Radius.small,
    backgroundColor: Pop.yellow,
    paddingVertical: 4,
  },
  dateDay: { fontWeight: '900', fontSize: 22, lineHeight: 26, color: Pop.ink },
  dateMonth: { color: Pop.ink, textTransform: 'uppercase', fontSize: 11, lineHeight: 14 },
  mineName: { fontWeight: '900', fontSize: 17, lineHeight: 22, color: Pop.ink },
  cancel: { alignSelf: 'flex-start', marginTop: Spacing.two },
});
