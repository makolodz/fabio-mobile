import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { USE_MOCKS } from '@/api/config';
import { Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';

/** Bandeau affiché tant que l'appli utilise des données simulées. */
export function SimulatedBanner() {
  if (!USE_MOCKS) return null;
  return (
    <SafeAreaView edges={['top']} style={styles.bar}>
      <ThemedText type="small" style={styles.text}>
        Données simulées (API non branchée)
      </ThemedText>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: '#F5A623', paddingHorizontal: Spacing.three, paddingBottom: Spacing.one },
  text: { color: '#000000', textAlign: 'center' },
});
