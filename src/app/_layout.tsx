import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="user" />
      <Stack.Screen name="my-bookings" />
      <Stack.Screen name="admin" />
      <Stack.Screen name="admin-approvals" />
      <Stack.Screen name="profile" />
    </Stack>
  );
}