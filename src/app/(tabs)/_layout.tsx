import AppTabs from '@/components/app-tabs';
import { LiveSync } from '@/components/live-sync';

export default function TabsLayout() {
  return (
    <>
      <LiveSync />
      <AppTabs />
    </>
  );
}
