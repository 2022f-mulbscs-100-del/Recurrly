
import "@/global.css";
import { useAuth } from "@clerk/expo";
import { useRouter } from "expo-router";
import { usePostHog } from "posthog-react-native";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";

export default function Settings() {
  const { signOut } = useAuth();
  const router = useRouter();
  const posthog = usePostHog();

  const handleSignOut = async () => {
    try {
      posthog.capture("user_signed_out");
      posthog.reset();
      await signOut();
      router.replace("/(auth)/sign-in");
    } catch (err) {
      console.error("🚨 Sign-out error:", err);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Settings</Text>

        <View style={styles.section}>
          <Text style={styles.text}>Update your profile details anytime.</Text>
          <Text style={styles.text}>
            Manage app notifications and reminders.
          </Text>
          <Text style={styles.text}>
            Choose the preferences that suit your routine.
          </Text>
          <Text style={styles.text}>
            Control privacy options for your account.
          </Text>
          <Text style={styles.text}>
            Keep everything personalized and secure.
          </Text>
        </View>

        <Pressable
          style={styles.signOutButton}
          onPress={handleSignOut}
        >
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff9e3",
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#081126",
    marginBottom: 20,
    fontFamily: "sans-bold",
  },
  section: {
    marginBottom: 40,
  },
  text: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
    lineHeight: 20,
    fontFamily: "sans-regular",
  },
  signOutButton: {
    backgroundColor: "#dc2626",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  signOutText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "sans-semibold",
  },
});
