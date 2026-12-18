
const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000/api";

export interface DeliveryAddress {
  label: string;
  street: string;
  suburb: string;
  city: string;
  postalCode: string;
}

export interface CreateOrderData {
  orderType: "delivery" | "collection";
  deliveryAddress?: DeliveryAddress;
}

export interface Order {
  _id: string;
  orderType: "delivery" | "collection";
  subtotalInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  status: string;
  paymentStatus: string;
  createdAt?: string;
}

export interface CreateOrderResponse {
  message: string;
  order: Order;
}

export async function createOrder(
  token: string,
  data: CreateOrderData
): Promise<Order> {
  const response = await fetch(`${API_URL}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const result = (await response.json()) as CreateOrderResponse;

  if (!response.ok) {
    throw new Error(result.message || "Could not create your order.");
  }

  if (!result.order?._id) {
    throw new Error("The server did not return a valid order.");
  }

  return result.order;
}
