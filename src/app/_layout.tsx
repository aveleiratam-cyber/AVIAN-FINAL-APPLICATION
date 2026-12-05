import { Stack } from 'expo-router';
import { ProfileProvider } from '../context/ProfileContext';
import { NotificationProvider } from '../hooks/useAdafruitNotifications';

export const unstable_settings = {
  anchor: 'index',
  initialRouteName: 'index',
};

export default function RootLayout() {
  return (
    <ProfileProvider>
      <NotificationProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="auth/login" />
          <Stack.Screen name="(tabs)" />

          <Stack.Screen name="notification" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="device-control" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="chick-profile" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="iot-devices" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="change-password" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="faq" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="profile" options={{ animation: 'slide_from_right' }} />
        </Stack>
      </NotificationProvider>
    </ProfileProvider>
  );
}