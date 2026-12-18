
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
  registerUser,
} from "../store/authSlice";
import {
  useAppDispatch,
  useAppSelector,
} from "../store/store";

export default function RegisterScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const { loading, error } = useAppSelector((state) => state.auth);

  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState("");

  const handleRegister = async () => {
    setValidationError("");
    dispatch(clearAuthError());

    if (
      !name.trim() ||
      !surname.trim() ||
      !phone.trim() ||
      !email.trim() ||
      !password ||
      !confirmPassword
    ) {
      setValidationError("Please complete all the fields.");
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setValidationError("Please enter a valid email address.");
      return;
    }

    if (!/^[+0-9\s()-]{7,20}$/.test(phone.trim())) {
      setValidationError("Please enter a valid contact number.");
      return;
    }

    if (password.length < 8) {
      setValidationError("Your password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setValidationError("Your passwords do not match.");
      return;
    }

    try {
      await dispatch(
        registerUser({
          name: name.trim(),
          surname: surname.trim(),
          phone: phone.trim(),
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
          <Text style={styles.eyebrow}>JOIN US AT THE TABLE</Text>
          <Text style={styles.heading}>A seat just for you.</Text>
          <Text style={styles.subtitle}>
            Create your account and get ready for delicious moments.
          </Text>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Create account</Text>
          <Text style={styles.formSubtitle}>
            Let's get to know you.
          </Text>

          <View style={styles.nameRow}>
            <View style={[styles.inputGroup, styles.halfInput]}>
              <Text style={styles.label}>FIRST NAME</Text>
              <TextInput
                style={styles.input}
                placeholder="Your name"
                placeholderTextColor="#A49A91"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                autoComplete="given-name"
              />
            </View>

            <View style={[styles.inputGroup, styles.halfInput]}>
              <Text style={styles.label}>SURNAME</Text>
              <TextInput
                style={styles.input}
                placeholder="Your surname"
                placeholderTextColor="#A49A91"
                value={surname}
                onChangeText={setSurname}
                autoCapitalize="words"
                autoComplete="family-name"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>CONTACT NUMBER</Text>
            <TextInput
              style={styles.input}
              placeholder="+27 00 000 0000"
              placeholderTextColor="#A49A91"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              autoComplete="tel"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>EMAIL ADDRESS</Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor="#A49A91"
              value={email}
              onChangeText={setEmail}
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
                placeholder="At least 8 characters"
                placeholderTextColor="#A49A91"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="new-password"
              />

              <Pressable onPress={() => setShowPassword(!showPassword)}>
                <Text style={styles.showPassword}>
                  {showPassword ? "HIDE" : "SHOW"}
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>CONFIRM PASSWORD</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your password again"
              placeholderTextColor="#A49A91"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="off"
            />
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
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>CREATE ACCOUNT</Text>
            )}
          </Pressable>

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Already have an account? </Text>
            <Pressable onPress={() => router.push("/login")}>
              <Text style={styles.loginLink}>Sign in</Text>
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
    paddingTop: 25,
    paddingBottom: 28,
  },
  topSection: {
    alignItems: "center",
    marginBottom: 30,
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
    marginBottom: 22,
  },
  eyebrow: {
    color: "#B95F43",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 9,
  },
  heading: {
    color: "#302923",
    fontSize: 31,
    lineHeight: 38,
    fontWeight: "800",
    marginBottom: 9,
  },
  subtitle: {
    color: "#81766D",
    fontSize: 14,
    lineHeight: 21,
  },
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 21,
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
    marginBottom: 5,
  },
  formSubtitle: {
    color: "#8D8177",
    fontSize: 13,
    marginBottom: 23,
  },
  nameRow: {
    flexDirection: "row",
    gap: 12,
  },
  halfInput: {
    flex: 1,
    minWidth: 0,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    color: "#62574E",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.1,
    marginBottom: 8,
  },
  input: {
    height: 51,
    borderWidth: 1,
    borderColor: "#EAE3DC",
    borderRadius: 12,
    paddingHorizontal: 12,
    color: "#302923",
    fontSize: 13,
    backgroundColor: "#FFFEFC",
  },
  passwordContainer: {
    height: 51,
    borderWidth: 1,
    borderColor: "#EAE3DC",
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 10,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFEFC",
  },
  passwordInput: {
    flex: 1,
    color: "#302923",
    fontSize: 13,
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
    marginBottom: 16,
  },
  errorText: {
    color: "#A33E2A",
    fontSize: 12,
    lineHeight: 18,
  },
  primaryButton: {
    height: 54,
    borderRadius: 12,
    backgroundColor: "#B95F43",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    marginTop: 22,
  },
  loginText: {
    color: "#81766D",
    fontSize: 12,
  },
  loginLink: {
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
    marginTop: 27,
  },
});
