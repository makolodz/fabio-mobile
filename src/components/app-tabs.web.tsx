import { Image } from 'expo-image';
import { Tabs, TabList, TabTrigger, TabSlot, TabTriggerSlotProps, TabListProps } from 'expo-router/ui';
import { Pressable, View, StyleSheet, type PressableProps } from 'react-native';

import { BorderWidth, MaxContentWidth, Pop, Radius, Shadow, Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';

// Version web : même barre en bas que sur le téléphone (onglets natifs).
const ICONS = {
  home: require('@/assets/images/tabIcons/machines.png'),
  reservations: require('@/assets/images/tabIcons/calendar.png'),
  stock: require('@/assets/images/tabIcons/box.png'),
  rules: require('@/assets/images/tabIcons/bell.png'),
};

export default function AppTabs() {
  return (
    <Tabs>
      {/* La barre est flottante en bas : on réserve sa hauteur pour ne pas masquer le contenu. */}
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="home" href="/" asChild>
            <TabButton icon={ICONS.home}>Machines</TabButton>
          </TabTrigger>
          <TabTrigger name="reservations" href="/reservations" asChild>
            <TabButton icon={ICONS.reservations}>Réserver</TabButton>
          </TabTrigger>
          <TabTrigger name="stock" href="/stock" asChild>
            <TabButton icon={ICONS.stock}>Matières</TabButton>
          </TabTrigger>
          <TabTrigger name="rules" href="/rules" asChild>
            <TabButton icon={ICONS.rules}>Règles</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({ children, isFocused, icon, ...props }: TabTriggerSlotProps & { icon: number }) {
  const color = isFocused ? Pop.violet : Pop.muted;
  return (
    <Pressable {...(props as PressableProps)} style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
      <View style={[styles.iconPill, isFocused && styles.iconPillOn]}>
        <Image source={icon} style={styles.icon} tintColor={color} />
      </View>
      <ThemedText type="smallBold" style={{ color, fontWeight: isFocused ? '900' : '700' }}>
        {children}
      </ThemedText>
    </Pressable>
  );
}

export function CustomTabList(props: TabListProps) {
  return (
    <View {...props} style={styles.tabListContainer}>
      <View style={styles.innerContainer}>{props.children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    padding: Spacing.three,
    alignItems: 'center',
  },
  innerContainer: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: Spacing.two,
    backgroundColor: Pop.white,
    borderRadius: Radius.card,
    borderWidth: BorderWidth,
    borderColor: Pop.ink,
    boxShadow: Shadow.small,
  },
  tab: { alignItems: 'center', gap: 2, flex: 1 },
  iconPill: { paddingHorizontal: Spacing.three, paddingVertical: 4, borderRadius: Radius.pill },
  iconPillOn: { backgroundColor: Pop.soft },
  icon: { width: 24, height: 24 },
  pressed: { opacity: 0.7 },
});
