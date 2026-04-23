import "@/global.css";
import { useSignIn } from "@clerk/expo";
import { type Href, Link, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { usePostHog } from "posthog-react-native";
import {
    ActivityIndicator,
    Pressable,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

interface FormErrors {
  email?: string;
  password?: string;
  general?: string;
}

// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const extractErrorMessage = (error: any): string => {
  if (!error) return "An unknown error occurred";
  
  // Clerk-specific error handling
  if (error.errors && Array.isArray(error.errors) && error.errors.length > 0) {
    return error.errors[0].message;
  }
  
  if (typeof error.message === "string") {
    return error.message;
  }
  
  if (typeof error === "string") {
    return error;
  }
  
  return "An unknown error occurred";
};

export default function SignInScreen() {
  const { signIn } = useSignIn();
  const router = useRouter();
  const posthog = usePostHog();

  // Form state
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  // Validation helpers
  const validateEmail = useCallback((email: string): boolean => {
    if (!email) {
      setErrors((prev) => ({ ...prev, email: "Email is required" }));
      return false;
    }
    if (!EMAIL_REGEX.test(email)) {
      setErrors((prev) => ({ ...prev, email: "Please enter a valid email" }));
      return false;
    }
    setErrors((prev) => ({ ...prev, email: undefined }));
    return true;
  }, []);

  const validatePassword = useCallback((pwd: string): boolean => {
    if (!pwd) {
      setErrors((prev) => ({ ...prev, password: "Password is required" }));
      return false;
    }
    setErrors((prev) => ({ ...prev, password: undefined }));
    return true;
  }, []);

  const handleEmailChange = (text: string) => {
    setEmailAddress(text);
    if (errors.email) {
      setErrors((prev) => ({ ...prev, email: undefined }));
    }
    if (errors.general) {
      setErrors((prev) => ({ ...prev, general: undefined }));
    }
  };

  const handlePasswordChange = (text: string) => {
    setPassword(text);
    if (errors.password) {
      setErrors((prev) => ({ ...prev, password: undefined }));
    }
    if (errors.general) {
      setErrors((prev) => ({ ...prev, general: undefined }));
    }
  };

  const handleSignIn = async () => {
    // Validate inputs
    const isEmailValid = validateEmail(emailAddress);
    const isPasswordValid = validatePassword(password);

    if (!isEmailValid || !isPasswordValid) return;

    if (!signIn) {
      setErrors((prev) => ({
        ...prev,
        general: "Sign in service is unavailable. Please try again.",
      }));
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      // Attempt sign-in with email and password
      const { error } = await signIn.password({
        emailAddress,
        password,
      });

      // Check if there's an error in the response
      if (error) {
        const errorMessage = extractErrorMessage(error);
        // console.error("Sign-in error:", errorMessage);

        posthog.capture("sign_in_failed", { error_message: errorMessage });

        // Provide user-friendly messages for common errors
        if (errorMessage.toLowerCase().includes("password")) {
          setErrors((prev) => ({
            ...prev,
            password: errorMessage,
          }));
        } else if (errorMessage.toLowerCase().includes("email")) {
          setErrors((prev) => ({
            ...prev,
            email: errorMessage,
          }));
        } else {
          setErrors((prev) => ({
            ...prev,
            general: errorMessage,
          }));
        }
        return;
      }

      // Handle different sign-in statuses based on signIn object
      if (signIn.status === "complete") {
        // Sign-in successful
        try {
          await signIn.finalize();
          posthog.identify(emailAddress, { $set: { email: emailAddress } });
          posthog.capture("user_signed_in", { method: "email" });
          // Navigate after finalize completes
          router.replace("/(tabs)" as Href);
        } catch (finalizeError) {
          const errorMessage = extractErrorMessage(finalizeError);
          setErrors((prev) => ({
            ...prev,
            general: `Sign-in successful but failed to complete: ${errorMessage}`,
          }));
        }
      } else if (signIn.status === "needs_second_factor") {
        // TODO: Handle multi-factor authentication
        setErrors((prev) => ({
          ...prev,
          general:
            "Multi-factor authentication required. This feature is being implemented.",
        }));
      } else if (signIn.status === "needs_client_trust") {
        // Handle MFA via email
        try {
          const emailCodeFactor = signIn.supportedSecondFactors?.find(
            (factor: any) => factor.strategy === "email_code"
          );

          if (emailCodeFactor) {
            await signIn.mfa.sendEmailCode();
            setErrors((prev) => ({
              ...prev,
              general:
                "A verification code has been sent to your email. Please check your inbox.",
            }));
          } else {
            setErrors((prev) => ({
              ...prev,
              general: "Verification required but email code is not available.",
            }));
          }
        } catch (mfaError) {
          const errorMessage = extractErrorMessage(mfaError);
          // console.error("MFA error:", mfaError);
          setErrors((prev) => ({
            ...prev,
            general: `Failed to send verification code: ${errorMessage}`,
          }));
        }
      } else {
        // Unknown status
        // console.error("Unexpected sign-in status:", signIn.status);
        setErrors((prev) => ({
          ...prev,
          general: "An unexpected error occurred. Please try again.",
        }));
      }
    } catch (err) {
      const errorMessage = extractErrorMessage(err);
    //   console.error("Sign in error:", err);

      posthog.capture("sign_in_failed", { error_message: errorMessage });
      posthog.capture("$exception", {
        $exception_list: [
          {
            type: (err as Error)?.name ?? "Error",
            value: errorMessage,
            stacktrace: { type: "raw", frames: (err as Error)?.stack ?? "" },
          },
        ],
        $exception_source: "sign-in",
      });

      setErrors((prev) => ({
        ...prev,
        general: errorMessage,
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const isFormValid = emailAddress.trim() && password && !isLoading;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logo}>R</Text>
          <Text style={styles.brandName}>Recurly</Text>
          <Text style={styles.brandSubtitle}>SMART BILLING</Text>
        </View>

        {/* Welcome Section */}
        <View style={styles.welcomeSection}>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>
            Sign in to continue managing your subscriptions
          </Text>
        </View>

        {/* Error Message */}
        {errors.general && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errors.general}</Text>
          </View>
        )}

        {/* Email Input */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Email address</Text>
          <TextInput
            style={[styles.input, errors.email ? styles.inputError : null]}
            placeholder="Enter your email"
            placeholderTextColor="#999"
            value={emailAddress}
            onChangeText={handleEmailChange}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!isLoading}
            testID="email-input"
          />
          {errors.email && (
            <Text style={styles.fieldError}>{errors.email}</Text>
          )}
        </View>

        {/* Password Input */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={[styles.input, errors.password ? styles.inputError : null]}
            placeholder="Enter your password"
            placeholderTextColor="#999"
            value={password}
            onChangeText={handlePasswordChange}
            secureTextEntry={true}
            editable={!isLoading}
            testID="password-input"
          />
          {errors.password && (
            <Text style={styles.fieldError}>{errors.password}</Text>
          )}
        </View>

        {/* Sign In Button */}
        <Pressable
          style={[
            styles.button,
            !isFormValid && styles.buttonDisabled,
            isLoading && styles.buttonLoading,
          ]}
          onPress={handleSignIn}
          disabled={!isFormValid}
          testID="sign-in-button"
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.buttonText}>Sign in</Text>
          )}
        </Pressable>

        {/* Sign Up Link */}
        <View style={styles.signUpSection}>
          <Text style={styles.signUpText}>New to Recurly? </Text>
          <Link href="/(auth)/sign-up" asChild>
            <Pressable>
              <Text style={styles.signUpLink}>Create an account</Text>
            </Pressable>
          </Link>
        </View>
      </View>

      {/* Footer Note */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Your data is secure and encrypted
        </Text>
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
    paddingTop: 30,
    paddingBottom: 20,
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: "#ea7a53",
    color: "#fff",
    fontSize: 32,
    fontWeight: "700",
    textAlign: "center",
    textAlignVertical: "center",
    marginBottom: 12,
    fontFamily: "sans-bold",
  },
  brandName: {
    fontSize: 24,
    fontWeight: "700",
    color: "#081126",
    fontFamily: "sans-bold",
  },
  brandSubtitle: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
    letterSpacing: 1.5,
    fontFamily: "sans-semibold",
  },
  welcomeSection: {
    marginBottom: 28,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#081126",
    marginBottom: 8,
    fontFamily: "sans-bold",
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
    fontFamily: "sans-regular",
  },
  errorBanner: {
    backgroundColor: "#ffe5e5",
    borderLeftWidth: 4,
    borderLeftColor: "#dc2626",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 20,
  },
  errorText: {
    color: "#b91c1c",
    fontSize: 13,
    fontFamily: "sans-regular",
    lineHeight: 18,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#081126",
    marginBottom: 8,
    fontFamily: "sans-semibold",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    backgroundColor: "#fff",
    color: "#081126",
    fontFamily: "sans-regular",
  },
  inputError: {
    borderColor: "#dc2626",
    backgroundColor: "#fff5f5",
  },
  fieldError: {
    color: "#dc2626",
    fontSize: 12,
    marginTop: 6,
    fontFamily: "sans-regular",
  },
  button: {
    backgroundColor: "#ea7a53",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
    minHeight: 48,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonLoading: {
    opacity: 0.8,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "sans-semibold",
  },
  signUpSection: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },
  signUpText: {
    fontSize: 14,
    color: "#666",
    fontFamily: "sans-regular",
  },
  signUpLink: {
    fontSize: 14,
    color: "#ea7a53",
    fontWeight: "600",
    fontFamily: "sans-semibold",
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    alignItems: "center",
  },
  footerText: {
    fontSize: 12,
    color: "#999",
    fontFamily: "sans-regular",
  },
});
