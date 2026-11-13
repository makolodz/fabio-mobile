import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { cancelReservation, createReservation, listReservations } from '@/api/reservations';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useMachines } from '@/hooks/use-machines';
import { useTheme } from '@/hooks/use-theme';

const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17];
const DAYS = [0, 1, 2];

function slotStart(dayOffset: number, hour: number) {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, 0, 0, 0);
  return d;
}

const fmtDay = (offset: number) =>
  slotStart(offset, 0).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtRange = (r: { startsAt: string; endsAt: string }) => {
  const s = new Date(r.startsAt);
  const e = new Date(r.endsAt);
  const t = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return `${s.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} ${t(s)}–${t(e)}`;
};

export default function ReservationsScreen() {
  const theme = useTheme();
  const qc = useQueryClient();
  const machines = useMachines().data ?? [];
  const [machineId, setMachineId] = useState<string | null>(null);
  const [day, setDay] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const selected = machineId ?? machines[0]?.id ?? null;

  // Toutes les réservations à venir : sert aux créneaux de la machine choisie et à « Mes réservations ».
  const all = useQuery({ queryKey: ['reservations'], queryFn: () => listReservations() });
  const slots = { data: all.data?.filter((r) => r.machineId === selected) };
  const mine = { data: all.data?.filter((r) => r.mine) };

  const refresh = () => qc.invalidateQueries({ queryKey: ['reservations'] });
  const create = useMutation({
    mutationFn: (start: Date) =>
      createReservation(selected as string, start.toISOString(), new Date(start.getTime() + 3600_000).toISOString()),
    onSuccess: () => { setMessage('Réservation enregistrée.'); refresh(); },
    onError: (e: Error) => { setMessage(e.message); refresh(); },
  });
  const cancel = useMutation({
    mutationFn: cancelReservation,
    onSuccess: () => { setMessage('Réservation annulée.'); refresh(); },
    onError: (e: Error) => setMessage(e.message),
  });

  function slotStatus(start: Date): 'free' | 'taken' | 'mine' | 'past' {
    // L'heure en cours reste réservable (le serveur refuse seulement un créneau déjà terminé).
    if (start.getTime() + 3600_000 <= Date.now()) return 'past';
    const end = start.getTime() + 3600_000;
    const hit = slots.data?.find((r) => start.getTime() < Date.parse(r.endsAt) && end > Date.parse(r.startsAt));
    return hit ? (hit.mine ? 'mine' : 'taken') : 'free';
  }

  const chip = (active: boolean) => [styles.chip, { backgroundColor: active ? '#2F6FDE' : theme.backgroundElement }];
  const chipText = (active: boolean) => ({ color: active ? '#ffffff' : theme.text });
  const machineName = (id: string) => machines.find((m) => m.id === id)?.name ?? 'Machine';

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>Réserver</ThemedText>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
            {machines.map((m) => (
              <Pressable key={m.id} style={chip(m.id === selected)} onPress={() => setMachineId(m.id)}>
                <ThemedText type="small" style={chipText(m.id === selected)}>{m.name}</ThemedText>
              </Pressable>
            ))}
          </ScrollView>
          <View style={styles.row}>
            {DAYS.map((d) => (
              <Pressable key={d} style={chip(d === day)} onPress={() => setDay(d)}>
                <ThemedText type="small" style={chipText(d === day)}>{fmtDay(d)}</ThemedText>
              </Pressable>
            ))}
          </View>

          <View style={styles.grid}>
            {HOURS.map((h) => {
              const start = slotStart(day, h);
              const status = slotStatus(start);
              const disabled = status !== 'free' || create.isPending;
              return (
                <Pressable
                  key={h}
                  disabled={disabled}
                  onPress={() => create.mutate(start)}
                  style={[styles.slot, { backgroundColor: status === 'mine' ? '#2E9E5B' : theme.backgroundElement }, disabled && { opacity: status === 'mine' ? 1 : 0.45 }]}>
                  <ThemedText type="smallBold" style={status === 'mine' ? { color: '#fff' } : undefined}>{`${h}h`}</ThemedText>
                  <ThemedText type="small" themeColor={status === 'mine' ? undefined : 'textSecondary'} style={status === 'mine' ? { color: '#fff' } : undefined}>
                    {status === 'free' ? 'Libre' : status === 'mine' ? 'À moi' : status === 'taken' ? 'Pris' : 'Passé'}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
          {all.isError && (
            <ThemedText type="small" style={{ color: '#D64545' }}>
              {all.error instanceof Error ? all.error.message : 'Impossible de charger les réservations.'}
            </ThemedText>
          )}
          {message && <ThemedText type="small">{message}</ThemedText>}

          <ThemedText type="subtitle" style={styles.sub}>Mes réservations</ThemedText>
          {mine.data?.length === 0 && <ThemedText themeColor="textSecondary">Aucune réservation.</ThemedText>}
          {mine.data?.map((r) => (
            <ThemedView key={r.id} type="backgroundElement" style={styles.mineRow}>
              <View style={{ flexShrink: 1 }}>
                <ThemedText type="smallBold">{machineName(r.machineId)}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">{fmtRange(r)}</ThemedText>
              </View>
              <Pressable onPress={() => cancel.mutate(r.id)}>
                <ThemedText type="link">Annuler</ThemedText>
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
  row: { flexDirection: 'row', gap: Spacing.two },
  chip: { borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  slot: { width: '31%', borderRadius: Spacing.two, padding: Spacing.two, alignItems: 'center' },
  sub: { fontSize: 24, lineHeight: 30, marginTop: Spacing.two },
  mineRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderRadius: Spacing.two, padding: Spacing.three, gap: Spacing.two },
});
