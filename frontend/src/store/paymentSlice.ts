
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  initializePayment as initializePaymentRequest,
  verifyPayment as verifyPaymentRequest,
  type InitializePaymentResponse,
  type VerifyPaymentResponse,
} from "../services/paymentService";

interface PaymentState {
  authorizationUrl: string | null;
  reference: string | null;
  verification: VerifyPaymentResponse | null;
  loading: boolean;
  verifying: boolean;
  error: string | null;
  isPaid: boolean;
}

const initialState: PaymentState = {
  authorizationUrl: null,
  reference: null,
  verification: null,
  loading: false,
  verifying: false,
  error: null,
  isPaid: false,
};

export const startPayment = createAsyncThunk<
  InitializePaymentResponse,
  { token: string; orderId: string },
  { rejectValue: string }
>("payment/initialize", async ({ token, orderId }, { rejectWithValue }) => {
  try {
    return await initializePaymentRequest(token, orderId);
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Could not start payment."
    );
  }
});

export const confirmPayment = createAsyncThunk<
  VerifyPaymentResponse,
  { token: string; reference: string },
  { rejectValue: string }
>("payment/verify", async ({ token, reference }, { rejectWithValue }) => {
  try {
    return await verifyPaymentRequest(token, reference);
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Payment verification failed."
    );
  }
});

const paymentSlice = createSlice({
  name: "payment",
  initialState,
  reducers: {
    clearPayment: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(startPayment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(startPayment.fulfilled, (state, action) => {
        state.loading = false;
        state.authorizationUrl = action.payload.authorizationUrl;
        state.reference = action.payload.payment.reference;
      })
      .addCase(startPayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Could not start payment.";
      })
      .addCase(confirmPayment.pending, (state) => {
        state.verifying = true;
        state.error = null;
      })
      .addCase(confirmPayment.fulfilled, (state, action) => {
        state.verifying = false;
        state.verification = action.payload;
        state.isPaid = action.payload.order.paymentStatus === "paid";
      })
      .addCase(confirmPayment.rejected, (state, action) => {
        state.verifying = false;
        state.error = action.payload || "Payment verification failed.";
      });
  },
});

export const { clearPayment } = paymentSlice.actions;
export default paymentSlice.reducer;
