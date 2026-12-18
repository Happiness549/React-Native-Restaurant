import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  login,
  register,
  AuthResponse,
  LoginData,
  RegisterData,
} from "../services/authService";

const AUTH_STORAGE_KEY = "the_table_auth";

interface AuthState {
  user: AuthResponse["user"] | null;
  token: string | null;
  isAuthenticated: boolean;
  isReady: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  isReady: false,
  loading: false,
  error: null,
};

// Save the login session on the device.
async function saveSession(session: AuthResponse) {
  await AsyncStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify(session)
  );
}

// Register a customer.
export const registerUser = createAsyncThunk<
  AuthResponse,
  RegisterData,
  { rejectValue: string }
>("auth/register", async (data, { rejectWithValue }) => {
  try {
    const session = await register(data);
    await saveSession(session);
    return session;
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Registration failed."
    );
  }
});

// Log in an existing customer.
export const loginUser = createAsyncThunk<
  AuthResponse,
  LoginData,
  { rejectValue: string }
>("auth/login", async (data, { rejectWithValue }) => {
  try {
    const session = await login(data);
    await saveSession(session);
    return session;
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Login failed."
    );
  }
});

// Restore the saved session when the app opens.
export const restoreSession = createAsyncThunk<
  AuthResponse | null,
  void,
  { rejectValue: string }
>("auth/restoreSession", async (_, { rejectWithValue }) => {
  try {
    const savedSession = await AsyncStorage.getItem(AUTH_STORAGE_KEY);

    if (!savedSession) {
      return null;
    }

    const session: AuthResponse = JSON.parse(savedSession);

    if (!session.token || !session.user) {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }

    return session;
  } catch {
    await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
    return rejectWithValue("Could not restore your session.");
  }
});

// Log out and remove the saved session.
export const logoutUser = createAsyncThunk(
  "auth/logout",
  async () => {
    await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuthError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Registration
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.isReady = true;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Registration failed.";
      })

      // Login
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.isReady = true;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Login failed.";
      })

      // Restore session
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.isReady = true;

        if (action.payload) {
          state.user = action.payload.user;
          state.token = action.payload.token;
          state.isAuthenticated = true;
        }
      })
      .addCase(restoreSession.rejected, (state) => {
        state.isReady = true;
      })

      // Logout
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
        state.isReady = true;
        state.error = null;
      });
  },
});

export const { clearAuthError } = authSlice.actions;

export default authSlice.reducer;