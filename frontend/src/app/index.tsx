
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import { useAppSelector } from "../store/store";

export default function Index() {
  const router = useRouter();

  const { isReady, isAuthenticated } = useAppSelector(
    (state) => state.auth
  );

  useEffect(() => {
    if (isReady) {
      router.replace(isAuthenticated ? "/menu" : "/login");
    }
  }, [isReady, isAuthenticated, router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#B95F43" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF7F2",
    alignItems: "center",
    justifyContent: "center",
  },
});


