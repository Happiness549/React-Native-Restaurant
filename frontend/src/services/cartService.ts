
import type { MenuItem } from "./menuService";

export interface SelectedCustomization {
  groupId: string;
  optionIds: string[];
}

export interface CartItem {
  _id: string;
  menuItem: MenuItem | string;
  quantity: number;
  selectedCustomizations: SelectedCustomization[];
}

export interface Cart {
  _id: string;
  user: string;
  items: CartItem[];
  createdAt: string;
  updatedAt: string;
}

const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000/api";

async function cartRequest(
  endpoint: string,
  token: string,
  method = "GET",
  body?: object
): Promise<Cart> {
  const response = await fetch(`${API_URL}/cart${endpoint}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to update your cart.");
  }

  if (!result.cart) {
    throw new Error("The server returned an unexpected cart response.");
  }

  return result.cart as Cart;
}

export function getCart(token: string): Promise<Cart> {
  return cartRequest("", token);
}

export function addCartItem(
  token: string,
  data: {
    menuItemId: string;
    quantity: number;
    selectedCustomizations: SelectedCustomization[];
  }
): Promise<Cart> {
  return cartRequest("", token, "POST", data);
}

export function updateCartItem(
  token: string,
  itemId: string,
  data: {
    quantity?: number;
    selectedCustomizations?: SelectedCustomization[];
  }
): Promise<Cart> {
  return cartRequest(`/${itemId}`, token, "PUT", data);
}

export function removeCartItem(
  token: string,
  itemId: string
): Promise<Cart> {
  return cartRequest(`/${itemId}`, token, "DELETE");
}

export function clearCart(token: string): Promise<Cart> {
  return cartRequest("", token, "DELETE");
}

