import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { cancelPrintRequest, requestPrintStart } from '@/api/print-jobs';
import { listReservations } from '@/api/reservations';
import type { PrintJobStatus } from '@/api/types';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BorderWidth, BottomTabInset, MaxContentWidth, Pop, PopStyles, Spacing } from '@/constants/theme';
import { useMachines } from '@/hooks/use-machines';
import { pickJob, PRINT_JOBS_KEY, usePrintJobs } from '@/hooks/use-print-job';
import { ensureNotificationPermission } from '@/notifications/local';

const STATUS_LABEL: Record<PrintJobStatus, string> = {
  queued: 'Demande envoyée',
  printing: 'En cours',
  finished: 'Terminée',
  failed: 'Échec',
  cancelled: 'Annulée',
};

export default function PrintScreen() {
  const qc = useQueryClient();
  const machines = useMachines();
  // Seule l'imprimante 3D est suivie et lançable ici. Le serveur revérifie tout.
  const printer = machines.data?.find((m) => m.kind === 'printer3d');
  const jobs = usePrintJobs();
  const job = pickJob(jobs.data, printer?.id);
  const active = job?.status === 'queued' || job?.status === 'printing';
  const reservations = useQuery({ queryKey: ['reservations'], queryFn: () => listReservations() });
  const [error, setError] = useState<string | null>(null);

  // Le lancer à distance exige une de mes réservations en cours sur l'imprimante.
  const now = Date.now();
  const currentReservation = reservations.data?.find(
    (r) => r.mine && r.machineId === printer?.id && Date.parse(r.startsAt) <= now && Date.parse(r.endsAt) > now,
  );

  const refresh = () => {
    qc.invalidateQueries({ queryKey: PRINT_JOBS_KEY });
    qc.invalidateQueries({ queryKey: ['machines'] });
  };
  const start = useMutation({
    mutationFn: () => requestPrintStart(printer!.id, currentReservation!.id),
    onSuccess: () => { setError(null); refresh(); },
    onError: (e: Error) => { setError(e.message); refresh(); },
  });
  const cancel = useMutation({
    mutationFn: (id: string) => cancelPrintRequest(id),
    onSuccess: () => { setError(null); refresh(); },
    onError: (e: Error) => { setError(e.message); refresh(); },
  });

  const canAsk = !!printer && printer.remoteStartAllowed && printer.state === 'free' && !!currentReservation && !active;
  const why = !printer
    ? null
    : active
      ? null
      : printer.state !== 'free'
        ? 'Disponible seulement quand l’imprimante est libre.'
        : !currentReservation
          ? 'Il faut une réservation en cours sur l’imprimante (onglet Réserver).'
          : null;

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

  const loadError = machines.error ?? jobs.error;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title" style={styles.title}>Impression</ThemedText>
          {(machines.isLoading || jobs.isLoading) && <ActivityIndicator />}
          {loadError && (
            <ThemedText type="small" style={PopStyles.error}>
              {loadError instanceof Error ? loadError.message : 'Impossible de lire l’impression.'}
            </ThemedText>
          )}
          {machines.data && !printer && <ThemedText themeColor="textSecondary">Aucune imprimante 3D enregistrée.</ThemedText>}
          {jobs.data && printer && !job && <ThemedText themeColor="textSecondary">Aucune impression.</ThemedText>}
          {job && (
            <ThemedView type="backgroundElement" style={[PopStyles.card, styles.card]}>
              <ThemedText type="subtitle" style={styles.status}>{STATUS_LABEL[job.status]}</ThemedText>
              {job.status === 'queued' && (
                <ThemedText type="small" themeColor="textSecondary">
                  Le serveur a enregistré ta demande ; l’imprimante démarre quand le worker l’a prise en charge.
                </ThemedText>
              )}
              {job.progressPct != null && (
                <>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${Math.min(100, Math.max(0, job.progressPct))}%` }]} />
                  </View>
                  <ThemedText type="smallBold">{Math.round(job.progressPct)} %</ThemedText>
                </>
              )}
              {job.status === 'printing' && job.progressPct == null && (
                <ThemedText type="small" themeColor="textSecondary">Avancement non disponible.</ThemedText>
              )}
              {job.simulated && (
                <View style={styles.sim}>
                  <ThemedText type="smallBold" style={styles.simText}>SIMULÉ · avancement simulé, pas la vraie imprimante</ThemedText>
                </View>
              )}
              {job.status === 'queued' && (
                <Pressable onPress={() => cancel.mutate(job.id)} disabled={cancel.isPending}>
                  <ThemedText type="link">Annuler la demande</ThemedText>
                </Pressable>
              )}
              <ThemedText type="small" themeColor="textSecondary">
                Une notification s&apos;affiche à la fin tant que l&apos;appli est ouverte.
              </ThemedText>
            </ThemedView>
          )}
          {printer && printer.remoteStartAllowed && (
            <View style={styles.launch}>
              <Pressable
                onPress={confirmStart}
                disabled={!canAsk || start.isPending}
                style={[PopStyles.button, (!canAsk || start.isPending) && { opacity: 0.45 }]}>
                <ThemedText style={PopStyles.buttonText}>Lancer à distance</ThemedText>
              </Pressable>
              {why && <ThemedText type="small" themeColor="textSecondary">{why}</ThemedText>}
              {error && <ThemedText type="small" style={PopStyles.error}>{error}</ThemedText>}
              <ThemedText type="small" themeColor="textSecondary">
                L&apos;appli envoie une demande ; le serveur vérifie et peut la refuser.
              </ThemedText>
            </View>
          )}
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
  card: { padding: Spacing.three, gap: Spacing.two, marginRight: 6, marginBottom: 6 },
  status: { fontSize: 24, lineHeight: 30 },
  track: { height: 20, borderRadius: 999, borderWidth: BorderWidth, borderColor: Pop.ink, backgroundColor: Pop.soft, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: Pop.green },
  launch: { gap: Spacing.two, paddingRight: 6, paddingBottom: 6 },
  sim: { alignSelf: 'flex-start', backgroundColor: Pop.violet, borderWidth: 2, borderColor: Pop.ink, borderRadius: 12, borderStyle: 'dashed', paddingHorizontal: Spacing.two },
  simText: { color: Pop.white, fontWeight: '900' },
});
