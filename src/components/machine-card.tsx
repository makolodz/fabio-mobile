import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { Machine, MachineKind, MachineState, Reservation } from '@/api/types';
import { BorderWidth, Pop, PopStyles, Radius, Spacing } from '@/constants/theme';

import { PopButton, Tag } from './pop';
import { ThemedText } from './themed-text';

export const STATE_STYLE: Record<MachineState, { label: string; color: string; hint: string }> = {
  free: { label: 'Libre', color: Pop.green, hint: 'Tu peux y aller' },
  running: { label: 'En marche', color: Pop.yellow, hint: 'Quelqu’un l’utilise' },
  fault: { label: 'En panne', color: Pop.pink, hint: 'Ne pas utiliser' },
  unknown: { label: 'Inconnu', color: Pop.grey, hint: 'Pas de mesure récente' },
};

export const KIND: Record<MachineKind, { label: string; code: string }> = {
  printer3d: { label: 'Imprimante 3D', code: '3D' },
  laser: { label: 'Découpe laser', code: 'LZ' },
  autre: { label: 'Machine', code: 'FX' },
};

function formatTime(iso: string | null) {
  if (!iso) return 'Aucune mesure reçue';
  return `Mesuré à ${new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
}

const hhmm = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

function bookingLine(r: Reservation, now: number) {
  const s = new Date(r.startsAt);
  const e = new Date(r.endsAt);
  const who = r.mine ? ' par toi' : r.memberName ? ` par ${r.memberName}` : '';
  if (s.getTime() <= now) return `Réservée${who} jusqu’à ${hhmm(e)}`;
  const today = new Date(now).toDateString() === s.toDateString();
  const day = today ? 'aujourd’hui' : s.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' });
  return `Prochaine réservation ${day} à ${hhmm(s)}${r.mine ? ' (toi)' : ''}`;
}

export function MachineCard({
  machine,
  next,
  now,
  watching,
  onWatch,
  watchBusy,
  plug,
}: {
  machine: Machine;
  /** Réservation en cours ou prochaine réservation de cette machine. */
  next?: Reservation;
  now: number;
  /** Vrai si j'ai déjà une règle « préviens-moi quand elle est libre ». */
  watching: boolean;
  onWatch: () => void;
  watchBusy?: boolean;
  /** Commande de la prise : présente seulement pour le fabmanager. */
  plug?: { pending: boolean | null; onToggle: (on: boolean) => void };
}) {
  const s = STATE_STYLE[machine.state];
  const k = KIND[machine.kind] ?? KIND.autre;
  const busy = machine.state !== 'free' || (next && Date.parse(next.startsAt) <= now);
  return (
    <View style={[PopStyles.card, styles.card]}>
      <View style={styles.top}>
        <View style={[styles.badge, { backgroundColor: s.color }]}>
          <ThemedText style={styles.badgeCode}>{k.code}</ThemedText>
        </View>
        <View style={styles.titleBox}>
          <ThemedText type="small" themeColor="textSecondary">{k.label}</ThemedText>
          <ThemedText style={styles.name}>{machine.name}</ThemedText>
        </View>
        {machine.simulated && <Tag label="Simulé" color={Pop.soft} small />}
      </View>

      <View style={[styles.status, { backgroundColor: s.color }]}>
        <View style={styles.statusLeft}>
          <View style={[styles.pulse, machine.state === 'running' && styles.pulseOn]} />
          <ThemedText style={styles.statusLabel}>{s.label}</ThemedText>
        </View>
        <ThemedText type="small" style={styles.statusHint}>{s.hint}</ThemedText>
      </View>

      <View style={styles.meta}>
        <ThemedText type="small" themeColor="textSecondary">{formatTime(machine.stateAt)}</ThemedText>
        {machine.powerW != null && (
          <ThemedText type="smallBold" style={styles.power}>{Math.round(machine.powerW)} W</ThemedText>
        )}
      </View>
      {machine.simulated && (
        <ThemedText type="small" themeColor="textSecondary">
          Valeur produite par le simulateur, pas par la vraie machine.
        </ThemedText>
      )}
      {next && (
        <View style={styles.booking}>
          <ThemedText type="smallBold" style={{ color: Pop.ink }}>{bookingLine(next, now)}</ThemedText>
        </View>
      )}
      {machine.hasPlug && (
        <View style={styles.plug}>
          <View style={[styles.plugDot, { backgroundColor: machine.plugOn ? Pop.green : machine.plugOn === false ? Pop.grey : Pop.white }]} />
          <ThemedText type="smallBold" style={styles.plugText}>
            Prise {machine.plugOn === null ? 'état inconnu' : machine.plugOn ? 'allumée' : 'coupée'}
          </ThemedText>
          {plug &&
            (plug.pending !== null ? (
              <Tag label={plug.pending ? 'Allumage…' : 'Coupure…'} color={Pop.yellow} small />
            ) : (
              <PopButton
                label={machine.plugOn ? 'Couper' : 'Allumer'}
                variant={machine.plugOn ? 'ghost' : 'primary'}
                small
                onPress={() => plug.onToggle(!machine.plugOn)}
              />
            ))}
        </View>
      )}
      {watching ? (
        <Tag label="✓ Tu seras prévenu quand elle sera libre" color={Pop.soft} small />
      ) : busy ? (
        <PopButton label="Me prévenir quand elle est libre" variant="secondary" small busy={watchBusy} onPress={onWatch} />
      ) : null}
      <PopButton
        label="Historique 24 h / 7 j →"
        variant="secondary"
        small
        style={{ alignSelf: 'flex-start' }}
        onPress={() => router.push({ pathname: '/machine/[id]', params: { id: machine.id } })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.three, gap: Spacing.three, marginRight: 6 },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  badge: {
    width: 56,
    height: 56,
    borderRadius: Radius.input,
    borderWidth: BorderWidth,
    borderColor: Pop.ink,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-4deg' }],
  },
  badgeCode: { fontWeight: '900', fontSize: 20, color: Pop.ink, letterSpacing: -0.5 },
  titleBox: { flex: 1 },
  name: { fontSize: 22, lineHeight: 27, fontWeight: '900', color: Pop.ink },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    borderWidth: 2,
    borderColor: Pop.ink,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
  },
  statusLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  pulse: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: Pop.ink, backgroundColor: Pop.white },
  pulseOn: { backgroundColor: Pop.ink },
  statusLabel: { fontWeight: '900', fontSize: 18, lineHeight: 22, color: Pop.ink },
  statusHint: { color: Pop.ink, flexShrink: 1, textAlign: 'right' },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  power: { color: Pop.ink },
  plug: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Pop.bg,
    borderWidth: 2,
    borderColor: Pop.ink,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  plugDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: Pop.ink },
  plugText: { flex: 1, color: Pop.ink },
  booking: {
    borderLeftWidth: 4,
    borderLeftColor: Pop.violet,
    paddingLeft: Spacing.two,
  },
});
