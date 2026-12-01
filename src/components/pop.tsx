import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { BorderWidth, Pop, Radius, Shadow, Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';

// Briques visuelles « Pop » partagées par les écrans : en-tête, étiquette, bouton, section.

export function ScreenHeader({
  eyebrow,
  eyebrowColor = Pop.yellow,
  title,
  subtitle,
  right,
}: {
  eyebrow?: string;
  eyebrowColor?: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        {eyebrow ? <Tag label={eyebrow} color={eyebrowColor} rotate /> : <View />}
        {right}
      </View>
      <ThemedText style={styles.title}>{title}</ThemedText>
      {subtitle ? (
        <ThemedText themeColor="textSecondary" style={styles.subtitle}>
          {subtitle}
        </ThemedText>
      ) : null}
    </View>
  );
}

export function Tag({ label, color, rotate, small }: { label: string; color: string; rotate?: boolean; small?: boolean }) {
  return (
    <View style={[styles.tag, small && styles.tagSmall, { backgroundColor: color }, rotate && styles.rotate]}>
      <ThemedText style={[styles.tagText, small && styles.tagTextSmall]}>{label}</ThemedText>
    </View>
  );
}

export function SectionTitle({ children, count }: { children: string; count?: number }) {
  return (
    <View style={styles.section}>
      <ThemedText style={styles.sectionText}>{children}</ThemedText>
      {count !== undefined && (
        <View style={styles.count}>
          <ThemedText style={styles.countText}>{count}</ThemedText>
        </View>
      )}
      <View style={styles.sectionLine} />
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

const BUTTON_COLORS: Record<ButtonVariant, { bg: string; fg: string }> = {
  primary: { bg: Pop.violet, fg: Pop.white },
  secondary: { bg: Pop.soft, fg: Pop.ink },
  danger: { bg: Pop.pink, fg: Pop.ink },
  ghost: { bg: Pop.white, fg: Pop.ink },
};

export function PopButton({
  label,
  onPress,
  variant = 'primary',
  disabled,
  busy,
  small,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  busy?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = BUTTON_COLORS[variant];
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: c.bg },
        pressed && styles.pressed,
        off && styles.disabled,
        style,
      ]}>
      {busy ? (
        <ActivityIndicator color={c.fg} />
      ) : (
        <ThemedText style={[styles.buttonText, small && styles.buttonTextSmall, { color: c.fg }]}>{label}</ThemedText>
      )}
    </Pressable>
  );
}

/** Message d'état en bandeau (info, succès, erreur). */
export function Banner({ text, tone = 'info' }: { text: string; tone?: 'info' | 'ok' | 'error' }) {
  const bg = tone === 'error' ? Pop.pink : tone === 'ok' ? Pop.green : Pop.yellow;
  return (
    <View style={[styles.banner, { backgroundColor: bg }]}>
      <ThemedText type="smallBold" style={{ color: Pop.ink }}>
        {text}
      </ThemedText>
    </View>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.empty}>
      <ThemedText type="smallBold">{title}</ThemedText>
      {hint ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: Spacing.two, paddingTop: Spacing.three, paddingBottom: Spacing.one },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 },
  title: { fontSize: 40, lineHeight: 44, fontWeight: '900', letterSpacing: -1, color: Pop.ink },
  subtitle: { fontSize: 15, lineHeight: 22 },
  tag: {
    alignSelf: 'flex-start',
    borderWidth: 2,
    borderColor: Pop.ink,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 3,
  },
  tagSmall: { paddingHorizontal: Spacing.two, paddingVertical: 1 },
  rotate: { transform: [{ rotate: '-2deg' }], boxShadow: Shadow.small },
  tagText: { color: Pop.ink, fontWeight: '900', fontSize: 12, lineHeight: 16, letterSpacing: 0.6, textTransform: 'uppercase' },
  tagTextSmall: { fontSize: 11, lineHeight: 15 },
  section: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: Spacing.three },
  sectionText: { fontSize: 22, lineHeight: 28, fontWeight: '900', color: Pop.ink },
  count: { backgroundColor: Pop.ink, borderRadius: Radius.pill, minWidth: 26, paddingHorizontal: 7, alignItems: 'center' },
  countText: { color: Pop.white, fontWeight: '900', fontSize: 13, lineHeight: 22 },
  sectionLine: { flex: 1, height: 3, backgroundColor: Pop.ink, borderRadius: 2, opacity: 0.12 },
  button: {
    borderWidth: BorderWidth,
    borderColor: Pop.ink,
    borderRadius: Radius.pill,
    paddingVertical: 14,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: Shadow.small,
    minHeight: 54,
  },
  buttonSmall: { paddingVertical: 6, paddingHorizontal: Spacing.three, minHeight: 36, borderWidth: 2 },
  buttonText: { fontWeight: '900', fontSize: 16, lineHeight: 22 },
  buttonTextSmall: { fontSize: 13, lineHeight: 18 },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: '1px 1px 0 #1b1535' },
  disabled: { opacity: 0.45 },
  banner: { borderWidth: 2, borderColor: Pop.ink, borderRadius: Radius.small, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  empty: {
    borderWidth: 2,
    borderColor: Pop.ink,
    borderStyle: 'dashed',
    borderRadius: Radius.input,
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.one,
    opacity: 0.8,
  },
});
