import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" options={{ title: "Login" }} />
      <Stack.Screen name="dashboard" options={{ title: "Dashboard" }} />
      <Stack.Screen name="encomenda" options={{ title: "Detalhes da Encomenda" }} />
      <Stack.Screen name="motorista" options={{ title: "Busca Motorista" }} />
    </Stack>
  );
}