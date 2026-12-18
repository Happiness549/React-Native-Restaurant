
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";

import {
  clearAuthError,
  loginUser,
} from "../store/authSlice";
import {
  useAppDispatch,
  useAppSelector,
} from "../store/store";

export default function LoginScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const { loading, error } = useAppSelector((state) => state.auth);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState("");

  const handleLogin = async () => {
    setValidationError("");
    dispatch(clearAuthError());

    if (!email.trim() || !password) {
      setValidationError("Please enter your email and password.");
      return;
    }

    if (!/\S+@\S+\.\S+/.test(email.trim())) {
      setValidationError("Please enter a valid email address.");
      return;
    }

    try {
      await dispatch(
        loginUser({
          email: email.trim().toLowerCase(),
          password,
        })
      ).unwrap();

      router.replace("/menu");
    } catch {
      // The Redux slice stores and displays the error.
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* <StatusBar style="dark" backgroundColor="#FAF7F2" /> */}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topSection}>
          <Text style={styles.brand}>THE TABLE.</Text>
          <View style={styles.brandLine} />
          <Text style={styles.tagline}>GOOD FOOD. GOOD COMPANY.</Text>
        </View>

        <View style={styles.intro}>
          <Text style={styles.eyebrow}>WELCOME BACK</Text>
          <Text style={styles.heading}>Your table is waiting.</Text>
          <Text style={styles.subtitle}>
            Sign in to discover your favourites and enjoy something delicious.
          </Text>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Sign in</Text>
          <Text style={styles.formSubtitle}>
            Enter your details to continue.
          </Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>EMAIL ADDRESS</Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor="#A49A91"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                dispatch(clearAuthError());
                setValidationError("");
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>PASSWORD</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Enter your password"
                placeholderTextColor="#A49A91"
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  dispatch(clearAuthError());
                  setValidationError("");
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="current-password"
              />

              <Pressable onPress={() => setShowPassword(!showPassword)}>
                <Text style={styles.showPassword}>
                  {showPassword ? "HIDE" : "SHOW"}
                </Text>
              </Pressable>
            </View>
          </View>

          {!!(validationError || error) && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>
                {validationError || error}
              </Text>
            </View>
          )}

          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.buttonPressed,
              loading && styles.buttonDisabled,
            ]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>SIGN IN</Text>
            )}
          </Pressable>

          <View style={styles.registerRow}>
            <Text style={styles.registerText}>New to THE TABLE? </Text>
            <Pressable onPress={() => router.push("/register")}>
              <Text style={styles.registerLink}>Create an account</Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.footer}>
          MADE WITH CARE. SERVED WITH LOVE.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF7F2",
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 35,
    paddingBottom: 28,
  },
  topSection: {
    alignItems: "center",
    marginBottom: 42,
  },
  brand: {
    color: "#302923",
    fontSize: 27,
    fontWeight: "800",
    letterSpacing: 3,
  },
  brandLine: {
    width: 38,
    height: 3,
    backgroundColor: "#B95F43",
    marginTop: 9,
    marginBottom: 8,
  },
  tagline: {
    color: "#8D8177",
    fontSize: 9,
    letterSpacing: 2,
    fontWeight: "600",
  },
  intro: {
    marginBottom: 25,
  },
  eyebrow: {
    color: "#B95F43",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 10,
  },
  heading: {
    color: "#302923",
    fontSize: 32,
    lineHeight: 39,
    fontWeight: "800",
    marginBottom: 10,
  },
  subtitle: {
    color: "#81766D",
    fontSize: 14,
    lineHeight: 22,
  },
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 23,
    shadowColor: "#302923",
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.07,
    shadowRadius: 18,
    elevation: 3,
  },
  formTitle: {
    color: "#302923",
    fontSize: 23,
    fontWeight: "800",
    marginBottom: 6,
  },
  formSubtitle: {
    color: "#8D8177",
    fontSize: 13,
    marginBottom: 26,
  },
  inputGroup: {
    marginBottom: 19,
  },
  label: {
    color: "#62574E",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.3,
    marginBottom: 9,
  },
  input: {
    height: 53,
    borderWidth: 1,
    borderColor: "#EAE3DC",
    borderRadius: 12,
    paddingHorizontal: 15,
    color: "#302923",
    fontSize: 14,
    backgroundColor: "#FFFEFC",
  },
  passwordContainer: {
    height: 53,
    borderWidth: 1,
    borderColor: "#EAE3DC",
    borderRadius: 12,
    paddingLeft: 15,
    paddingRight: 13,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFEFC",
  },
  passwordInput: {
    flex: 1,
    color: "#302923",
    fontSize: 14,
  },
  showPassword: {
    color: "#B95F43",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    padding: 6,
  },
  errorBox: {
    backgroundColor: "#FBEDEA",
    borderRadius: 10,
    padding: 12,
    marginBottom: 17,
  },
  errorText: {
    color: "#A33E2A",
    fontSize: 12,
    lineHeight: 18,
  },
  primaryButton: {
    height: 55,
    borderRadius: 12,
    backgroundColor: "#B95F43",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 5,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.8,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  registerRow: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    marginTop: 24,
  },
  registerText: {
    color: "#81766D",
    fontSize: 12,
  },
  registerLink: {
    color: "#B95F43",
    fontSize: 12,
    fontWeight: "800",
  },
  footer: {
    color: "#A49A91",
    fontSize: 9,
    fontWeight: "600",
    letterSpacing: 1.5,
    textAlign: "center",
    marginTop: 32,
  },
});
