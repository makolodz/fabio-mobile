import { StyleSheet, View } from 'react-native';

import type { Machine, MachineState } from '@/api/types';
import { BorderWidth, Pop, PopStyles, Radius, Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

const LABELS: Record<MachineState, { label: string; color: string }> = {
  free: { label: 'Libre', color: Pop.green },
  running: { label: 'En marche', color: Pop.yellow },
  fault: { label: 'En panne', color: Pop.pink },
  unknown: { label: 'Inconnu', color: Pop.grey },
};

function formatTime(iso: string | null) {
  if (!iso) return 'aucune mesure reçue';
  return `dernière mesure à ${new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
}

export function MachineCard({ machine }: { machine: Machine }) {
  const { label, color } = LABELS[machine.state];
  return (
    <ThemedView type="backgroundElement" style={[PopStyles.card, styles.card]}>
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
        <View style={styles.sim}>
          <ThemedText type="smallBold" style={styles.simText}>
            SIMULÉ · valeur simulée, pas la vraie machine
          </ThemedText>
        </View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.three, gap: Spacing.one },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  name: { fontSize: 22, lineHeight: 28, flexShrink: 1 },
  badge: { borderRadius: Radius.pill, borderWidth: BorderWidth, borderColor: Pop.ink, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one },
  badgeText: { color: Pop.ink, fontWeight: '900' },
  sim: { alignSelf: 'flex-start', backgroundColor: Pop.violet, borderWidth: 2, borderColor: Pop.ink, borderRadius: Radius.small, borderStyle: 'dashed', paddingHorizontal: Spacing.two, marginTop: Spacing.one },
  simText: { color: Pop.white, fontWeight: '900' },
});
