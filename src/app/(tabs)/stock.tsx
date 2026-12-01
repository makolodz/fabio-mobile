import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { listStock } from '@/api/stock';
import type { StockItem } from '@/api/types';
import { Banner, EmptyState, ScreenHeader, SectionTitle, Tag } from '@/components/pop';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BorderWidth, BottomTabInset, MaxContentWidth, Pop, PopStyles, Radius, Spacing } from '@/constants/theme';

const NO_CATEGORY = 'Autres';
const ACCENTS = [Pop.violet, Pop.blue, Pop.green, Pop.yellow, Pop.pink];

const fmt = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
const qty = (i: StockItem) => `${fmt(i.quantity)}${i.unit ? ` ${i.unit}` : ''}`;

/** Totaux par unité (on n'additionne jamais des kg et des plaques). */
function totals(items: StockItem[]) {
  const byUnit = new Map<string, number>();
  for (const i of items) byUnit.set(i.unit ?? '', (byUnit.get(i.unit ?? '') ?? 0) + i.quantity);
  return [...byUnit].map(([u, q]) => `${fmt(q)}${u ? ` ${u}` : ''}`).join(' · ');
}

export default function StockScreen() {
  const stock = useQuery({ queryKey: ['stock'], queryFn: listStock });
  const [filter, setFilter] = useState<string | null>(null);

  const groups = new Map<string, StockItem[]>();
  for (const i of stock.data ?? []) {
    const key = i.category ?? NO_CATEGORY;
    groups.set(key, [...(groups.get(key) ?? []), i]);
  }
  const categories = [...groups.keys()].sort((a, b) =>
    a === NO_CATEGORY ? 1 : b === NO_CATEGORY ? -1 : a.localeCompare(b, 'fr'),
  );
  const shown = filter && groups.has(filter) ? [filter] : categories;
  const low = (stock.data ?? []).filter((i) => i.low);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <ScreenHeader
            eyebrow="Inventaire"
            eyebrowColor={Pop.green}
            title="Matières"
            subtitle="Ce qui reste au fablab, tenu à jour par le fabmanager. Vérifie avant de venir."
          />

          {stock.isLoading && <ActivityIndicator color={Pop.violet} />}
          {stock.isError && (
            <Banner tone="error" text={stock.error instanceof Error ? stock.error.message : 'Impossible de charger l’inventaire.'} />
          )}
          {low.length > 0 && (
            <Banner tone="error" text={`Bientôt épuisé : ${low.map((i) => i.label).join(', ')}.`} />
          )}

          {categories.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
              {[null, ...categories].map((c) => {
                const active = c === filter || (c === null && !filter);
                return (
                  <Pressable key={c ?? 'all'} onPress={() => setFilter(c)} style={[styles.filter, active && styles.filterOn]}>
                    <ThemedText type="smallBold" style={{ color: active ? Pop.white : Pop.ink }}>
                      {c ?? 'Tout'}
                      {c ? ` · ${groups.get(c)!.length}` : ''}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          {stock.data?.length === 0 && <EmptyState title="Inventaire vide" hint="Le fabmanager n’a encore rien saisi." />}

          {shown.map((c) => {
            const items = groups.get(c)!;
            const accent = ACCENTS[categories.indexOf(c) % ACCENTS.length];
            return (
              <View key={c} style={styles.section}>
                <SectionTitle count={items.length}>{c}</SectionTitle>
                <ThemedText type="small" themeColor="textSecondary">Total : {totals(items)}</ThemedText>
                <View style={[PopStyles.card, styles.card]}>
                  <View style={[styles.stripe, { backgroundColor: accent }]} />
                  <View style={styles.rows}>
                    {items.map((i, idx) => (
                      <View key={i.id} style={[styles.row, idx > 0 && styles.sep]}>
                        <View style={styles.flex}>
                          <ThemedText type="smallBold" style={styles.label}>{i.label}</ThemedText>
                          <ThemedText type="small" themeColor="textSecondary">
                            Mis à jour le {new Date(i.updatedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                          </ThemedText>
                        </View>
                        <View style={styles.right}>
                          <ThemedText style={[styles.qty, i.low && { color: Pop.pink }]}>{qty(i)}</ThemedText>
                          {i.low && <Tag label="Stock bas" color={Pop.pink} small />}
                        </View>
                      </View>
                    ))}
                  </View>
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
  filters: { gap: Spacing.two, paddingRight: 6, paddingBottom: 4 },
  filter: {
    borderWidth: 2,
    borderColor: Pop.ink,
    borderRadius: Radius.pill,
    backgroundColor: Pop.white,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 2,
  },
  filterOn: { backgroundColor: Pop.ink },
  section: { gap: Spacing.two },
  card: { flexDirection: 'row', overflow: 'hidden', marginRight: 6 },
  stripe: { width: 14, borderRightWidth: BorderWidth, borderRightColor: Pop.ink },
  rows: { flex: 1, paddingHorizontal: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.three },
  sep: { borderTopWidth: 2, borderTopColor: Pop.soft },
  flex: { flex: 1 },
  label: { fontSize: 16, lineHeight: 21, color: Pop.ink },
  right: { alignItems: 'flex-end', gap: 4 },
  qty: { fontWeight: '900', fontSize: 18, lineHeight: 22, color: Pop.ink },
});
