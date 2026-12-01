import { useState } from 'react';
import { Image } from 'expo-image';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Banner, PopButton, Tag } from '@/components/pop';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Pop, PopStyles, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useSession } from '@/session/session-context';

export default function LoginScreen() {
  const { signIn } = useSession();
  const theme = useTheme();
    const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      await signIn(email, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Connexion impossible.');
    } finally {
      setBusy(false);
    }
  }

  const input = [PopStyles.input, styles.input];

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.form}>
          <Image source={require('@/assets/images/fabi.png')} style={styles.logo} accessibilityLabel="Fabi, la mascotte de Fabio" />
          <ThemedText type="title" style={styles.brand}>Fabio</ThemedText>
          <View style={styles.tagRow}>
            <Tag label="Le compagnon du fablab" color={Pop.yellow} rotate />
          </View>
          <ThemedText themeColor="textSecondary" style={styles.lead}>Connecte-toi pour voir et réserver les machines.</ThemedText>
          <TextInput
            style={input}
            placeholder="E-mail"
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={input}
            placeholder="Mot de passe"
            placeholderTextColor={theme.textSecondary}
            secureTextEntry
            autoComplete="password"
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={submit}
          />
          {error && <Banner tone="error" text={error} />}
          <PopButton label="Se connecter" busy={busy} disabled={!email || !password} onPress={submit} />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center' },
  safeArea: { flex: 1, width: '100%', maxWidth: MaxContentWidth, justifyContent: 'center', paddingHorizontal: Spacing.four },
  form: { gap: Spacing.three },
  logo: { width: 112, height: 112, alignSelf: 'center', borderRadius: 28, borderWidth: 3, borderColor: Pop.ink, boxShadow: Shadow.card },
  brand: { textAlign: 'center', color: Pop.violet, fontSize: 56, lineHeight: 60, letterSpacing: -1.5 },
  tagRow: { alignItems: 'center', marginTop: -Spacing.two },
  lead: { textAlign: 'center' },
  input: { padding: Spacing.three, fontSize: 16 },
  foot: { textAlign: 'center' },
});
