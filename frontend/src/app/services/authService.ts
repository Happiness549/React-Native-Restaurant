export interface AuthUser {
  _id: string;
  name: string;
  surname: string;
  email: string;
  phone: string;
  role: "customer" | "admin";
}

export interface RegisterData {
  name: string;
  surname: string;
  email: string;
  phone: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000/api";

async function request(
  endpoint: string,
  data: LoginData | RegisterData
): Promise<AuthResponse> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Something went wrong. Please try again.");
  }

  if (!result.token || !result.user) {
    throw new Error("The server returned an unexpected authentication response.");
  }

  return {
    token: result.token,
    user: result.user,
  };
}

export const register = (data: RegisterData) =>
  request("/auth/register", data);

export const login = (data: LoginData) =>
  request("/auth/login", data);