import { NativeTabs } from 'expo-router/native-tabs';
import { Pop } from '@/constants/theme';

export default function AppTabs() {
  return (
    <NativeTabs
      backgroundColor={Pop.white}
      indicatorColor={Pop.soft}
      iconColor={{ default: Pop.muted, selected: Pop.violet }}
      tintColor={Pop.violet}
      labelStyle={{ default: { color: Pop.muted, fontWeight: '700' }, selected: { color: Pop.violet, fontWeight: '900' } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Machines</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="house.fill"
          src={require('@/assets/images/tabIcons/machines.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="reservations">
        <NativeTabs.Trigger.Label>Réserver</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="calendar"
          src={require('@/assets/images/tabIcons/calendar.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="stock">
        <NativeTabs.Trigger.Label>Matières</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="shippingbox.fill"
          src={require('@/assets/images/tabIcons/box.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="rules">
        <NativeTabs.Trigger.Label>Règles</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="bell.fill"
          src={require('@/assets/images/tabIcons/bell.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
