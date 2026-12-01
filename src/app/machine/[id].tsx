import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { machineHistory, type HistorySeries } from '@/api/machines';
import { KIND, STATE_STYLE } from '@/components/machine-card';
import { Banner, EmptyState, PopButton, ScreenHeader, SectionTitle } from '@/components/pop';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BorderWidth, MaxContentWidth, Pop, PopStyles, Radius, Spacing } from '@/constants/theme';
import { useMachines } from '@/hooks/use-machines';

const SERIES_LABEL: Record<HistorySeries['kind'], { title: string; unit: string; color: string }> = {
  power: { title: 'Consommation de la prise', unit: 'W', color: Pop.yellow },
  pm: { title: 'Particules dans l’air', unit: 'µg/m³', color: Pop.blue },
  voc: { title: 'Composés organiques (COV)', unit: 'indice', color: Pop.blue },
  temperature: { title: 'Température', unit: '°C', color: Pop.pink },
  presence: { title: 'Présence', unit: '', color: Pop.green },
};

const hhmm = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const dayShort = (d: Date) => d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });

/** Histogramme simple (barres) : sans bibliothèque, lisible sur petit écran. */
function BarChart({ s, range }: { s: HistorySeries; range: '24h' | '7d' }) {
  const meta = SERIES_LABEL[s.kind];
  const max = Math.max(1, ...s.points.map((p) => p.value));
  const last = s.points[s.points.length - 1];
  const avg = s.points.reduce((a, p) => a + p.value, 0) / Math.max(1, s.points.length);
  const first = s.points[0];
  const fmt = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  return (
    <View style={[PopStyles.card, styles.chartCard]}>
      <View style={styles.chartHead}>
        <ThemedText type="smallBold" style={{ color: Pop.ink, flex: 1 }}>{meta.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">max {fmt(max)} {meta.unit}</ThemedText>
      </View>
      <View
        style={styles.chart}
        accessible
        accessibilityLabel={`${meta.title} : moyenne ${fmt(avg)} ${meta.unit}, maximum ${fmt(max)} ${meta.unit}`}>
        {s.points.map((p) => (
          <View key={p.at} style={styles.barSlot}>
            <View style={[styles.bar, { height: `${Math.max(3, (p.value / max) * 100)}%`, backgroundColor: meta.color }]} />
          </View>
        ))}
      </View>
      {first && last && (
        <View style={styles.axis}>
          <ThemedText type="small" themeColor="textSecondary">
            {range === '24h' ? hhmm(new Date(first.at)) : dayShort(new Date(first.at))}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {range === '24h' ? hhmm(new Date(last.at)) : dayShort(new Date(last.at))}
          </ThemedText>
        </View>
      )}
      <View style={styles.stats}>
        <ThemedText type="small" style={{ color: Pop.ink }}>
          Moyenne <ThemedText type="smallBold">{fmt(avg)} {meta.unit}</ThemedText>
        </ThemedText>
        {last && (
          <ThemedText type="small" style={{ color: Pop.ink }}>
            Dernière <ThemedText type="smallBold">{fmt(last.value)} {meta.unit}</ThemedText>
          </ThemedText>
        )}
      </View>
    </View>
  );
}

export default function MachineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const machine = useMachines().data?.find((m) => m.id === id);
  const [range, setRange] = useState<'24h' | '7d'>('24h');
  const history = useQuery({ queryKey: ['history', id, range], queryFn: () => machineHistory(id, range), enabled: !!id });
  const series = (history.data?.series ?? []).filter((s) => s.points.length > 0);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={styles.content}>
          <PopButton label="← Retour" variant="ghost" small style={{ alignSelf: 'flex-start', marginTop: Spacing.three }} onPress={() => router.back()} />
          <ScreenHeader
            eyebrow={machine ? KIND[machine.kind]?.label : 'Machine'}
            eyebrowColor={machine ? STATE_STYLE[machine.state].color : Pop.grey}
            title={machine?.name ?? 'Machine'}
            subtitle={machine ? `${STATE_STYLE[machine.state].label} · ${STATE_STYLE[machine.state].hint}` : undefined}
          />

          <View style={styles.toggle}>
            {(['24h', '7d'] as const).map((r) => (
              <Pressable
                key={r}
                accessibilityRole="button"
                accessibilityState={{ selected: r === range }}
                onPress={() => setRange(r)}
                style={[styles.toggleBtn, r === range && styles.toggleOn]}>
                <ThemedText type="smallBold" style={{ color: r === range ? Pop.white : Pop.ink }}>
                  {r === '24h' ? '24 heures' : '7 jours'}
                </ThemedText>
              </Pressable>
            ))}
          </View>

          <SectionTitle>Historique</SectionTitle>
          {history.isLoading && <ActivityIndicator color={Pop.violet} />}
          {history.isError && (
            <Banner tone="error" text={history.error instanceof Error ? history.error.message : 'Historique indisponible.'} />
          )}
          {!history.isLoading && !history.isError && series.length === 0 && (
            <EmptyState title="Pas encore de mesures" hint="Les courbes apparaissent dès que les capteurs de cette machine envoient des données." />
          )}
          {series.map((s) => (
            <BarChart key={s.sensorId} s={s} range={range} />
          ))}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center' },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth },
  content: { paddingHorizontal: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.six },
  toggle: { flexDirection: 'row', gap: Spacing.two },
  toggleBtn: {
    flex: 1,
    alignItems: 'center',
    borderWidth: BorderWidth,
    borderColor: Pop.ink,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.two,
    backgroundColor: Pop.white,
  },
  toggleOn: { backgroundColor: Pop.ink },
  chartCard: { padding: Spacing.three, gap: Spacing.two, marginRight: 6 },
  chartHead: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  chart: {
    height: 120,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    borderBottomWidth: 2,
    borderBottomColor: Pop.ink,
  },
  barSlot: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderTopLeftRadius: 3, borderTopRightRadius: 3, borderWidth: 1, borderColor: Pop.ink },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  stats: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
});
