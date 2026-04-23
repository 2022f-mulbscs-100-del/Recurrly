import "@/global.css";
import { useAuth } from "@clerk/expo";
import { Redirect, Stack } from "expo-router";

export default function AuthLayout() {
  const { isSignedIn, isLoaded } = useAuth();

  if (!isLoaded) {
    return null; // Show loading state while auth initializes
  }

  if (isSignedIn) {
    return <Redirect href="/(tabs)" />; // Redirect signed-in users to home
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
