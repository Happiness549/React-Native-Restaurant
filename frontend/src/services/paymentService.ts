
const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000/api";

export interface InitializePaymentResponse {
  message: string;
  payment: {
    id: string;
    reference: string;
    amountInCents: number;
    currency: string;
    status: string;
  };
  authorizationUrl: string;
  accessCode?: string;
}

export interface VerifyPaymentResponse {
  message: string;
  payment: {
    reference: string;
    status: string;
  };
  order: {
    _id: string;
    paymentStatus: string;
  };
}

export async function initializePayment(
  token: string,
  orderId: string
): Promise<InitializePaymentResponse> {
  const response = await fetch(`${API_URL}/payments/initialize`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ orderId }),
  });

  const result = (await response.json()) as InitializePaymentResponse & {
    message?: string;
  };

  if (!response.ok) {
    throw new Error(result.message || "Could not start payment.");
  }

  if (!result.authorizationUrl || !result.payment?.reference) {
    throw new Error("Paystack returned an incomplete payment response.");
  }

  return result;
}

export async function verifyPayment(
  token: string,
  reference: string
): Promise<VerifyPaymentResponse> {
  const response = await fetch(
    `${API_URL}/payments/verify/${encodeURIComponent(reference)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const result = (await response.json()) as VerifyPaymentResponse & {
    message?: string;
  };

  if (!response.ok) {
    throw new Error(result.message || "Payment verification failed.");
  }

  return result;
}
