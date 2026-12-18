
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const API_URL = "http://localhost:5000/api/auth";

export default function Index() {
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const [token, setToken] = useState("");

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Missing details", "Please enter your email and password.");
      return;
    }

    if (isRegistering && (!name.trim() || !surname.trim() || !phone.trim())) {
      Alert.alert("Missing details", "Please complete all registration fields.");
      return;
    }

    try {
      setLoading(true);

      const endpoint = isRegistering ? "/register" : "/login";

      const body = isRegistering
        ? { name, surname, email, phone, password }
        : { email, password };

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed.");
      }

      setToken(data.token);

      Alert.alert(
        isRegistering ? "Account created" : "Welcome back",
        isRegistering
          ? "Your account has been created successfully."
          : "You have logged in successfully."
      );
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.logo}>SAVOUR</Text>
          <Text style={styles.tagline}>Good food. Good moments.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>
            {isRegistering ? "Create Account" : "Welcome Back"}
          </Text>

          <Text style={styles.subtitle}>
            {isRegistering
              ? "Join us and enjoy delicious meals."
              : "Sign in to continue to your account."}
          </Text>

          {isRegistering && (
            <>
              <TextInput
                style={styles.input}
                placeholder="First name"
                placeholderTextColor="#999"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />

              <TextInput
                style={styles.input}
                placeholder="Surname"
                placeholderTextColor="#999"
                value={surname}
                onChangeText={setSurname}
                autoCapitalize="words"
              />

              <TextInput
                style={styles.input}
                placeholder="Phone number"
                placeholderTextColor="#999"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
            </>
          )}

          <TextInput
            style={styles.input}
            placeholder="Email address"
            placeholderTextColor="#999"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#999"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity
            style={styles.button}
            onPress={handleAuth}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>
                {isRegistering ? "Create Account" : "Sign In"}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setIsRegistering(!isRegistering)}
            style={styles.switchButton}
          >
            <Text style={styles.switchText}>
              {isRegistering
                ? "Already have an account? Sign in"
                : "Don't have an account? Register"}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>Freshly prepared, just for you.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F5EF",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  header: {
    alignItems: "center",
    marginBottom: 35,
  },
  logo: {
    fontSize: 36,
    fontWeight: "900",
    letterSpacing: 5,
    color: "#42694D",
  },
  tagline: {
    color: "#777",
    fontSize: 14,
    marginTop: 8,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 25,
    elevation: 4,
  },
  title: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#292929",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#777",
    marginBottom: 25,
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    borderRadius: 10,
    paddingHorizontal: 15,
    marginBottom: 15,
    color: "#292929",
    backgroundColor: "#FCFCFC",
  },
  button: {
    height: 54,
    backgroundColor: "#42694D",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  switchButton: {
    alignItems: "center",
    marginTop: 22,
  },
  switchText: {
    color: "#42694D",
    fontWeight: "600",
    fontSize: 13,
  },
  footer: {
    textAlign: "center",
    color: "#888",
    marginTop: 30,
    fontSize: 13,
  },
});

