import { StyleSheet, View } from 'react-native';

import type { Machine, MachineState } from '@/api/types';
import { Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

const LABELS: Record<MachineState, { label: string; color: string }> = {
  free: { label: 'Libre', color: '#2E9E5B' },
  running: { label: 'En marche', color: '#2F6FDE' },
  fault: { label: 'En panne', color: '#D64545' },
  unknown: { label: 'Inconnu', color: '#8A8F98' },
};

function formatTime(iso: string | null) {
  if (!iso) return 'aucune mesure reçue';
  return `dernière mesure à ${new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
}

export function MachineCard({ machine }: { machine: Machine }) {
  const { label, color } = LABELS[machine.state];
  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.row}>
        <ThemedText type="subtitle" style={styles.name}>
          {machine.name}
        </ThemedText>
        <View style={[styles.badge, { backgroundColor: color }]}>
          <ThemedText type="smallBold" style={styles.badgeText}>
            {label}
          </ThemedText>
        </View>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {formatTime(machine.stateAt)}
        {machine.powerW != null ? ` · ${machine.powerW} W` : ''}
      </ThemedText>
      {machine.state === 'unknown' && (
        <ThemedText type="small" themeColor="textSecondary">
          Pas de mesure récente : l&apos;état réel n&apos;est pas connu.
        </ThemedText>
      )}
      {machine.simulated && (
        <ThemedText type="small" style={styles.sim}>
          Valeur simulée (pas la vraie machine)
        </ThemedText>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.one },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  name: { fontSize: 22, lineHeight: 28, flexShrink: 1 },
  badge: { borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
  badgeText: { color: '#ffffff' },
  sim: { color: '#B97700' },
});
