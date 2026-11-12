import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { usePrintJob } from '@/hooks/use-print-job';
import { ensureNotificationPermission } from '@/notifications/local';

// Imprimante 3D : la seule machine suivie ici (id du contrat/mock, à remplacer par la liste réelle).
const PRINTER_ID = 'printer-1';

const STATUS_LABEL = { pending: 'En attente', running: 'En cours', finished: 'Terminée', failed: 'Échec' } as const;

export default function PrintScreen() {
  const { data: job, isLoading, isError } = usePrintJob(PRINTER_ID);

  useEffect(() => {
    ensureNotificationPermission();
  }, []);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ThemedText type="title" style={styles.title}>Impression</ThemedText>
        {isLoading && <ActivityIndicator />}
        {isError && <ThemedText themeColor="textSecondary">Impossible de lire l&apos;impression.</ThemedText>}
        {job === null && <ThemedText themeColor="textSecondary">Aucune impression en cours.</ThemedText>}
        {job && (
          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText type="subtitle" style={styles.status}>{STATUS_LABEL[job.status]}</ThemedText>
            {job.progress_pct != null ? (
              <>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${job.progress_pct}%` }]} />
                </View>
                <ThemedText type="smallBold">{job.progress_pct} %</ThemedText>
              </>
            ) : (
              <ThemedText type="small" themeColor="textSecondary">Avancement non disponible.</ThemedText>
            )}
            {job.simulated && (
              <ThemedText type="small" style={styles.sim}>Avancement simulé (pas la vraie imprimante)</ThemedText>
            )}
            <ThemedText type="small" themeColor="textSecondary">
              Une notification s&apos;affiche à la fin tant que l&apos;appli est ouverte.
            </ThemedText>
          </ThemedView>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center' },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, paddingHorizontal: Spacing.three, gap: Spacing.three, paddingBottom: BottomTabInset },
  title: { fontSize: 36, lineHeight: 40, paddingTop: Spacing.three },
  card: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  status: { fontSize: 24, lineHeight: 30 },
  track: { height: 12, borderRadius: 6, backgroundColor: '#8A8F9833', overflow: 'hidden' },
  fill: { height: 12, backgroundColor: '#2F6FDE' },
  sim: { color: '#B97700' },
});
