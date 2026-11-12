import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { startPrintJob } from '@/api/print-jobs';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useMachines } from '@/hooks/use-machines';
import { usePrintJob } from '@/hooks/use-print-job';
import { ensureNotificationPermission } from '@/notifications/local';

const STATUS_LABEL = { pending: 'En attente', running: 'En cours', finished: 'Terminée', failed: 'Échec' } as const;

export default function PrintScreen() {
  const qc = useQueryClient();
  const { data: machines } = useMachines();
  // Seule l'imprimante 3D est suivie et lançable ici. Le serveur revérifie tout.
  const printer = machines?.find((m) => m.kind === 'printer3d');
  const printerId = printer?.id ?? '';
  const { data: job, isLoading, isError } = usePrintJob(printerId);
  const [error, setError] = useState<string | null>(null);

  const start = useMutation({
    mutationFn: () => startPrintJob(printerId),
    onSuccess: () => {
      setError(null);
      qc.invalidateQueries({ queryKey: ['print-job', printerId] });
      qc.invalidateQueries({ queryKey: ['machines'] });
    },
    onError: (e: Error) => {
      setError(e.message);
      qc.invalidateQueries({ queryKey: ['machines'] });
    },
  });

  const canAsk = !!printer && printer.remote_start_allowed && printer.state === 'free' && job?.status !== 'running';

  function confirmStart() {
    const msg = 'Demander le lancement de l’impression sur l’imprimante 3D ?';
    if (Platform.OS === 'web') {
      if (window.confirm(msg)) start.mutate();
      return;
    }
    Alert.alert('Lancer à distance', msg, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Lancer', onPress: () => start.mutate() },
    ]);
  }

  useEffect(() => {
    ensureNotificationPermission();
  }, []);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ThemedText type="title" style={styles.title}>Impression</ThemedText>
        {(isLoading || !machines) && <ActivityIndicator />}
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
        {printer && printer.remote_start_allowed && (
          <View style={styles.launch}>
            <Pressable
              onPress={confirmStart}
              disabled={!canAsk || start.isPending}
              style={[styles.button, (!canAsk || start.isPending) && { opacity: 0.45 }]}>
              <ThemedText style={styles.buttonText}>Lancer à distance</ThemedText>
            </Pressable>
            {!canAsk && printer.state !== 'free' && (
              <ThemedText type="small" themeColor="textSecondary">
                Disponible seulement quand l&apos;imprimante est libre.
              </ThemedText>
            )}
            {error && <ThemedText type="small" style={styles.error}>{error}</ThemedText>}
            <ThemedText type="small" themeColor="textSecondary">
              L&apos;appli envoie une demande ; le serveur vérifie et peut la refuser.
            </ThemedText>
          </View>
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
  launch: { gap: Spacing.two },
  button: { backgroundColor: '#2F6FDE', borderRadius: Spacing.two, padding: Spacing.three, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontWeight: '600' },
  error: { color: '#D64545' },
  sim: { color: '#B97700' },
});
