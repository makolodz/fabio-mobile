import { StyleSheet, View } from 'react-native';

import type { MachineGroup } from '@/api/machine-groups';
import type { Reservation } from '@/api/types';
import { BorderWidth, Pop, PopStyles, Radius, Spacing } from '@/constants/theme';

import { KIND, STATE_STYLE } from './machine-card';
import { Tag } from './pop';
import { ThemedText } from './themed-text';

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** Carte d'un groupe de machines identiques : disponibilité globale puis chaque unité. */
export function GroupCard({ group, mine }: { group: MachineGroup; mine?: Reservation }) {
  const k = KIND[group.kind] ?? KIND.autre;
  const free = group.units.filter((u) => u.state === 'free').length;
  const total = group.units.length;
  const color = free > 0 ? Pop.green : group.units.some((u) => u.state === 'running') ? Pop.yellow : Pop.grey;
  const simulated = group.units.some((u) => u.simulated);
  const mineUnit = mine ? group.units.find((u) => u.id === mine.machineId) : undefined;

  return (
    <View style={[PopStyles.card, styles.card]}>
      <View style={styles.top}>
        <View style={[styles.badge, { backgroundColor: color }]}>
          <ThemedText style={styles.badgeCode}>{k.code}</ThemedText>
          <View style={styles.count}>
            <ThemedText style={styles.countText}>×{total}</ThemedText>
          </View>
        </View>
        <View style={styles.titleBox}>
          <ThemedText type="small" themeColor="textSecondary">{k.label} · {total} identiques</ThemedText>
          <ThemedText style={styles.name}>{group.name}</ThemedText>
        </View>
        {simulated && <Tag label="Simulé" color={Pop.soft} small />}
      </View>

      <View style={[styles.status, { backgroundColor: color }]}>
        <ThemedText style={styles.statusLabel}>
          {free > 0 ? `${free}/${total} libre${free > 1 ? 's' : ''}` : 'Aucune libre'}
        </ThemedText>
        <View style={styles.dots}>
          {group.units.map((u) => (
            <View key={u.id} style={[styles.dot, { backgroundColor: STATE_STYLE[u.state].color }]} />
          ))}
        </View>
      </View>

      <View style={styles.units}>
        {group.units.map((u, i) => (
          <View key={u.id} style={[styles.unit, i > 0 && styles.unitSep]}>
            <View style={[styles.unitDot, { backgroundColor: STATE_STYLE[u.state].color }]} />
            <ThemedText type="smallBold" style={styles.unitName} numberOfLines={1}>{u.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {STATE_STYLE[u.state].label}
              {u.powerW != null ? ` · ${Math.round(u.powerW)} W` : ''}
            </ThemedText>
          </View>
        ))}
      </View>

      {mine && mineUnit && (
        <View style={styles.booking}>
          <ThemedText type="smallBold" style={{ color: Pop.ink }}>
            Tu as {mineUnit.name} à {hhmm(mine.startsAt)}
          </ThemedText>
        </View>
      )}
      <ThemedText type="small" themeColor="textSecondary">
        Réserve « {group.name} » : Fabio te donne une unité libre.
      </ThemedText>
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
  badgeCode: { fontWeight: '900', fontSize: 20, color: Pop.ink },
  count: {
    position: 'absolute',
    right: -10,
    bottom: -8,
    backgroundColor: Pop.ink,
    borderRadius: Radius.pill,
    paddingHorizontal: 6,
  },
  countText: { color: Pop.white, fontWeight: '900', fontSize: 12, lineHeight: 18 },
  titleBox: { flex: 1 },
  name: { fontSize: 22, lineHeight: 27, fontWeight: '900', color: Pop.ink },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 2,
    borderColor: Pop.ink,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
  },
  statusLabel: { fontWeight: '900', fontSize: 18, lineHeight: 22, color: Pop.ink },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: Pop.ink },
  units: { borderWidth: 2, borderColor: Pop.soft, borderRadius: Radius.small, paddingHorizontal: Spacing.three },
  unit: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.two },
  unitSep: { borderTopWidth: 2, borderTopColor: Pop.soft },
  unitDot: { width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: Pop.ink },
  unitName: { flex: 1, color: Pop.ink },
  booking: { borderLeftWidth: 4, borderLeftColor: Pop.violet, paddingLeft: Spacing.two },
});
