import "@/global.css";
import { useSignIn } from "@clerk/expo";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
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
  code?: string;
  general?: string;
}

export default function VerifyEmailScreen() {
  const { signIn } = useSignIn();
  const router = useRouter();
  const { email } = useLocalSearchParams();

  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const validateCode = (codeInput: string): boolean => {
    if (!codeInput) {
      setErrors((prev) => ({ ...prev, code: "Code is required" }));
      return false;
    }
    if (!/^\d{6}$/.test(codeInput)) {
      setErrors((prev) => ({
        ...prev,
        code: "Code must be 6 digits",
      }));
      return false;
    }
    setErrors((prev) => ({ ...prev, code: undefined }));
    return true;
  };

  const handleCodeChange = (text: string) => {
    const sanitized = text.replace(/[^0-9]/g, "");
    setCode(sanitized);
    setErrors((prev) => ({ ...prev, general: undefined, code: undefined }));
  };

  const handleVerifyCode = async () => {
    const isCodeValid = validateCode(code);

    if (!isCodeValid) {
      return;
    }

    if (!signIn) {
      setErrors((prev) => ({
        ...prev,
        general: "Authentication service not ready",
      }));
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      await signIn.attemptFirstFactor({
        strategy: "email_code",
        code,
      });

      if (signIn.status === "complete") {
        router.replace("/(tabs)");
      } else {
        setErrors((prev) => ({
          ...prev,
          general: "Verification failed. Please try again.",
        }));
      }
    } catch (err: any) {
      const errorMessage =
        err?.errors?.[0]?.message || err?.message || "Verification failed";


      if (
        errorMessage.toLowerCase().includes("code") ||
        errorMessage.toLowerCase().includes("invalid")
      ) {
        setErrors((prev) => ({
          ...prev,
          code: "Invalid code. Please try again.",
        }));
      } else {
        setErrors((prev) => ({ ...prev, general: errorMessage }));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!signIn) {
      setErrors((prev) => ({
        ...prev,
        general: "Authentication service not ready",
      }));
      return;
    }

    try {
      await signIn.prepareFirstFactor({
        strategy: "email_code",
      });
      setErrors({});
    } catch (err: any) {
      const errorMessage =
        err?.errors?.[0]?.message || "Failed to resend code";
      console.error("🚨 Resend error:", err);
      setErrors((prev) => ({ ...prev, general: errorMessage }));
    }
  };

  const handleGoBack = () => {
    router.back();
  };

  const isFormValid = code.length === 6 && !isLoading;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logo}>R</Text>
          <Text style={styles.brandName}>Recurly</Text>
          <Text style={styles.brandSubtitle}>SMART BILLING</Text>
        </View>

        {/* Verification Section */}
        <View style={styles.welcomeSection}>
          <Text style={styles.title}>Verify your email</Text>
          <Text style={styles.subtitle}>
            We sent a code to {email}
          </Text>
        </View>

        {/* Error Message */}
        {errors.general && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errors.general}</Text>
          </View>
        )}

        {/* Code Input */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Verification code</Text>
          <TextInput
            style={[
              styles.input,
              styles.codeInput,
              errors.code ? styles.inputError : null,
            ]}
            placeholder="000000"
            placeholderTextColor="#999"
            value={code}
            onChangeText={handleCodeChange}
            keyboardType="numeric"
            maxLength={6}
            editable={!isLoading}
            testID="code-input"
          />
          {errors.code && (
            <Text style={styles.fieldError}>{errors.code}</Text>
          )}
        </View>

        {/* Verify Button */}
        <Pressable
          style={[
            styles.button,
            !isFormValid && styles.buttonDisabled,
            isLoading && styles.buttonLoading,
          ]}
          onPress={handleVerifyCode}
          disabled={!isFormValid}
          testID="verify-button"
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.buttonText}>Verify</Text>
          )}
        </Pressable>

        {/* Resend Code Link */}
        <View style={styles.resendSection}>
          <Text style={styles.resendText}>Did not receive the code? </Text>
          <Pressable onPress={handleResendCode} disabled={isLoading}>
            <Text style={styles.resendLink}>Resend</Text>
          </Pressable>
        </View>

        {/* Back Button */}
        <Pressable
          style={styles.backButton}
          onPress={handleGoBack}
          disabled={isLoading}
        >
          <Text style={styles.backButtonText}>← Back</Text>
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
  codeInput: {
    fontSize: 18,
    letterSpacing: 8,
    textAlign: "center",
    fontFamily: "sans-bold",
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
  resendSection: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
  },
  resendText: {
    fontSize: 14,
    color: "#666",
    fontFamily: "sans-regular",
  },
  resendLink: {
    fontSize: 14,
    color: "#ea7a53",
    fontWeight: "600",
    fontFamily: "sans-semibold",
  },
  backButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 16,
  },
  backButtonText: {
    color: "#666",
    fontSize: 14,
    fontFamily: "sans-regular",
  },
});

