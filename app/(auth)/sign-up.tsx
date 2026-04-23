import "@/global.css";
import { useSignUp } from "@clerk/expo";
import { Link, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { usePostHog } from "posthog-react-native";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface FormErrors {
  email?: string;
  password?: string;
  code?: string;
  general?: string;
}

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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignUpScreen() {
  const { signUp } = useSignUp();
  const router = useRouter();
  const posthog = usePostHog();

  const [step, setStep] = useState<"signup" | "verify">("signup");

  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  // ---------------- VALIDATION ----------------
  const validateEmail = useCallback((email: string): boolean => {
    if (!email) {
      setErrors((p) => ({ ...p, email: "Email is required" }));
      return false;
    }
    if (!EMAIL_REGEX.test(email)) {
      setErrors((p) => ({ ...p, email: "Please enter a valid email" }));
      return false;
    }
    setErrors((p) => ({ ...p, email: undefined }));
    return true;
  }, []);

  const validatePassword = useCallback((pwd: string): boolean => {
    if (!pwd) {
      setErrors((p) => ({ ...p, password: "Password is required" }));
      return false;
    }
    if (pwd.length < 6) {
      setErrors((p) => ({
        ...p,
        password: "Password must be at least 6 characters",
      }));
      return false;
    }
    setErrors((p) => ({ ...p, password: undefined }));
    return true;
  }, []);

  const validateCode = useCallback((codeValue: string): boolean => {
    if (!codeValue || codeValue.trim() === "") {
      setErrors((p) => ({ ...p, code: "Verification code is required" }));
      return false;
    }
    if (codeValue.trim().length < 6) {
      setErrors((p) => ({
        ...p,
        code: "Verification code must be at least 6 characters",
      }));
      return false;
    }
    setErrors((p) => ({ ...p, code: undefined }));
    return true;
  }, []);

  // Clear errors when user changes input
  const handleEmailChange = (text: string) => {
    setEmailAddress(text);
    if (errors.email) {
      setErrors((p) => ({ ...p, email: undefined }));
    }
    if (errors.general) {
      setErrors((p) => ({ ...p, general: undefined }));
    }
  };

  const handlePasswordChange = (text: string) => {
    setPassword(text);
    if (errors.password) {
      setErrors((p) => ({ ...p, password: undefined }));
    }
    if (errors.general) {
      setErrors((p) => ({ ...p, general: undefined }));
    }
  };

  const handleCodeChange = (text: string) => {
    setCode(text);
    if (errors.code) {
      setErrors((p) => ({ ...p, code: undefined }));
    }
    if (errors.general) {
      setErrors((p) => ({ ...p, general: undefined }));
    }
  };

  // ---------------- SIGN UP ----------------
  const handleSignUp = async () => {
    const isEmailValid = validateEmail(emailAddress);
    const isPasswordValid = validatePassword(password);

    if (!isEmailValid || !isPasswordValid) return;
    if (!signUp) {
      setErrors((p) => ({
        ...p,
        general: "Sign up service is unavailable. Please try again.",
      }));
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      posthog.capture("sign_up_submitted", { method: "email" });

      const response = await signUp.password({
        emailAddress,
        password,
      });

      // Check for errors in the response
      if (response.error) {
        const errorMessage = extractErrorMessage(response.error);
        setErrors((p) => ({ ...p, general: errorMessage }));
        setIsLoading(false);
        return;
      }

      // Send verification email
      try {
        await signUp.verifications.sendEmailCode();
        setStep("verify");
      } catch (emailError) {
        const errorMessage = extractErrorMessage(emailError);
        setErrors((p) => ({
          ...p,
          general: `Account created, but failed to send verification email: ${errorMessage}`,
        }));
      }
    } catch (err) {
      const errorMessage = extractErrorMessage(err);
    //   console.error("Sign up error:", err);
      setErrors((p) => ({ ...p, general: errorMessage }));
    } finally {
      setIsLoading(false);
    }
  };

  // ---------------- VERIFY ----------------
  const handleVerify = async () => {
    const isCodeValid = validateCode(code);
    if (!isCodeValid) return;

    if (!signUp) {
      setErrors((p) => ({
        ...p,
        general: "Verification service is unavailable. Please try again.",
      }));
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      posthog.capture("email_verification_submitted");

      // Verify the email code
      const verifyResponse = await signUp.verifications.verifyEmailCode({
        code: code.trim(),
      });

      // Check if verification was successful by checking the response status
      if (verifyResponse.error) {
        const errorMessage = extractErrorMessage(verifyResponse.error);
        // Check if it's an invalid/expired code error
        if (
          errorMessage.toLowerCase().includes("invalid") ||
          errorMessage.toLowerCase().includes("expired")
        ) {
          setErrors((p) => ({
            ...p,
            code: errorMessage,
          }));
        } else {
          setErrors((p) => ({
            ...p,
            general: errorMessage,
          }));
        }
        return;
      }

      // Finalize the sign-up
      try {
        await signUp.finalize();

        // Check if sign-up is complete
        if (signUp.status === "complete") {
          posthog.identify(emailAddress, {
            $set: { email: emailAddress },
            $set_once: { first_signup_date: new Date().toISOString() },
          });
          posthog.capture("user_signed_up", { method: "email" });
          // Successfully signed up, navigate to tabs
          router.replace("/(tabs)");
        } else {
          setErrors((p) => ({
            ...p,
            general: "Sign-up process incomplete. Please try again.",
          }));
        }
      } catch (finalizeError) {
        const errorMessage = extractErrorMessage(finalizeError);
        // console.error("Finalize error:", finalizeError);
        setErrors((p) => ({
          ...p,
          general: `Failed to complete sign-up: ${errorMessage}`,
        }));
      }
    } catch {
    //   console.error("Verification error:", err);
      setErrors((p) => ({
        ...p,
        code: "Invalid verification code. Please check and try again.",
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const isFormValid = emailAddress.trim() && password && !isLoading;

//   const SafeAreaView = styled(RNSafeAreaView);

  return (
    <SafeAreaView style={styles.container} className="pt-5">
      <View style={styles.content}>
        {/* HEADER */}
        <View style={styles.header}>
          <Text style={styles.logo}>R</Text>
          <Text style={styles.brandName}>Recurly</Text>
          <Text style={styles.brandSubtitle}>SMART BILLING</Text>
        </View>

        {/* TITLE */}
        <View style={styles.welcomeSection}>
          <Text style={styles.title}>
            {step === "signup" ? "Create account" : "Verify email"}
          </Text>

          <Text style={styles.subtitle}>
            {step === "signup"
              ? "Start managing your subscriptions smarter"
              : "Enter the code sent to your email"}
          </Text>
        </View>

        {/* ERROR */}
        {errors.general && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errors.general}</Text>
          </View>
        )}

        {/* ---------------- SIGNUP UI ---------------- */}
        {step === "signup" ? (
          <>
            {/* EMAIL */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Email address</Text>
              <TextInput
                style={[styles.input, errors.email && styles.inputError]}
                placeholder="Enter your email"
                value={emailAddress}
                onChangeText={handleEmailChange}
                onBlur={() => validateEmail(emailAddress)}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!isLoading}
              />
              {errors.email && (
                <Text style={styles.fieldError}>{errors.email}</Text>
              )}
            </View>

            {/* PASSWORD */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={[styles.input, errors.password && styles.inputError]}
                placeholder="Create password"
                value={password}
                onChangeText={handlePasswordChange}
                onBlur={() => validatePassword(password)}
                secureTextEntry
                editable={!isLoading}
              />
              {errors.password && (
                <Text style={styles.fieldError}>{errors.password}</Text>
              )}
            </View>

            {/* BUTTON */}
            <Pressable
              style={[styles.button, !isFormValid && styles.buttonDisabled]}
              onPress={handleSignUp}
              disabled={!isFormValid}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Create account</Text>
              )}
            </Pressable>
          </>
        ) : (
          /* ---------------- VERIFY UI ---------------- */
          <>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Verification code</Text>
              <TextInput
                style={[styles.input, errors.code && styles.inputError]}
                placeholder="Enter code"
                value={code}
                onChangeText={handleCodeChange}
                onBlur={() => validateCode(code)}
                keyboardType="number-pad"
                editable={!isLoading}
              />
              {errors.code && (
                <Text style={styles.fieldError}>{errors.code}</Text>
              )}
            </View>

            <Pressable
              style={[styles.button, (!code.trim() || isLoading) && styles.buttonDisabled]}
              onPress={handleVerify}
              disabled={!code.trim() || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Verify email</Text>
              )}
            </Pressable>

            <Pressable onPress={() => setStep("signup")} disabled={isLoading}>
              <Text style={{ marginTop: 12, color: isLoading ? "#ccc" : "#ea7a53" }}>
                Back
              </Text>
            </Pressable>
          </>
        )}

        {/* LOGIN */}
        {step === "signup" && (
          <View style={styles.signUpSection}>
            <Text style={styles.signUpText}>Already have an account? </Text>
            <Link href="/(auth)/sign-in" asChild>
              <Pressable>
                <Text style={styles.signUpLink}>Sign in</Text>
              </Pressable>
            </Link>
          </View>
        )}
      </View>

      {/* FOOTER */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Your data is secure and encrypted</Text>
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
    marginBottom: 12,
    lineHeight: 56,
  },

  brandName: {
    fontSize: 24,
    fontWeight: "700",
    color: "#081126",
  },

  brandSubtitle: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
    letterSpacing: 1.5,
  },

  welcomeSection: {
    marginBottom: 28,
  },

  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#081126",
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
  },

  errorBanner: {
    backgroundColor: "#ffe5e5",
    borderLeftWidth: 4,
    borderLeftColor: "#dc2626",
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },

  errorText: {
    color: "#b91c1c",
    fontSize: 13,
  },

  formGroup: {
    marginBottom: 16,
  },

  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#081126",
    marginBottom: 8,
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
  },

  inputError: {
    borderColor: "#dc2626",
    backgroundColor: "#fff5f5",
  },

  fieldError: {
    color: "#dc2626",
    fontSize: 12,
    marginTop: 6,
  },

  button: {
    backgroundColor: "#ea7a53",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 24,
  },

  buttonDisabled: {
    opacity: 0.5,
  },

  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },

  signUpSection: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
  },

  signUpText: {
    fontSize: 14,
    color: "#666",
  },

  signUpLink: {
    fontSize: 14,
    color: "#ea7a53",
    fontWeight: "600",
  },

  footer: {
    paddingBottom: 20,
    alignItems: "center",
  },

  footerText: {
    fontSize: 12,
    color: "#999",
  },
});