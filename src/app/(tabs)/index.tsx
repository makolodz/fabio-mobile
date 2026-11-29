import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLive } from '@/api/live-status';
import { MachineCard } from '@/components/machine-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, PopStyles, Spacing } from '@/constants/theme';
import { useMachines } from '@/hooks/use-machines';
import { useSession } from '@/session/session-context';

export default function MachinesScreen() {
  const live = useLive();
  const { signOut } = useSession();
  const { data, isLoading, isError, error, refetch, isRefetching } = useMachines();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <ThemedText type="title" style={styles.title}>
            Machines
          </ThemedText>
          <Pressable onPress={signOut} hitSlop={8}>
            <ThemedText type="link">Se déconnecter</ThemedText>
          </Pressable>
        </View>
        {!live && (
          <ThemedText type="small" style={[PopStyles.notice, styles.warn]}>
            Connexion temps réel perdue : les états affichés peuvent être périmés. Reconnexion en cours…
          </ThemedText>
        )}
        {data?.some((m) => m.simulated) && (
          <ThemedText type="small" style={[PopStyles.notice, styles.warn]}>
            Certaines valeurs viennent du simulateur et sont signalées comme telles.
          </ThemedText>
        )}
        {isLoading && <ActivityIndicator />}
        {isError && (
          <ThemedView type="backgroundElement" style={[PopStyles.card, styles.errorBox]}>
            <ThemedText type="smallBold">Impossible de charger les machines</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {error instanceof Error ? error.message : 'Erreur inconnue.'}
            </ThemedText>
            <Pressable onPress={() => refetch()}>
              <ThemedText type="link">Réessayer</ThemedText>
            </Pressable>
          </ThemedView>
        )}
        <FlatList
          data={data}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <MachineCard machine={item} />}
          contentContainerStyle={styles.list}
          onRefresh={refetch}
          refreshing={isRefetching}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center' },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, paddingHorizontal: Spacing.three },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 36, lineHeight: 40, paddingVertical: Spacing.three },
  warn: { marginBottom: Spacing.two },
  errorBox: { padding: Spacing.three, gap: Spacing.two, marginBottom: Spacing.three },
  list: { gap: Spacing.four, paddingRight: 6, paddingBottom: BottomTabInset + Spacing.four },
});
