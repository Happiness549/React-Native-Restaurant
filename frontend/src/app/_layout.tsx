import { useEffect } from "react";
import { Stack } from "expo-router";
import { Provider } from "react-redux";
import { store, useAppDispatch } from "./store/store";
import { restoreSession } from "./store/authSlice";

function AppNavigator() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <AppNavigator />
    </Provider>
  );
}