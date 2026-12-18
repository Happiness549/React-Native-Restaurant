
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  createOrder as createOrderRequest,
  type CreateOrderData,
  type Order,
} from "../services/orderService";

interface OrderState {
  currentOrder: Order | null;
  loading: boolean;
  error: string | null;
}

const initialState: OrderState = {
  currentOrder: null,
  loading: false,
  error: null,
};

export const createCustomerOrder = createAsyncThunk<
  Order,
  { token: string; data: CreateOrderData },
  { rejectValue: string }
>("order/create", async ({ token, data }, { rejectWithValue }) => {
  try {
    return await createOrderRequest(token, data);
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Could not create your order."
    );
  }
});

const orderSlice = createSlice({
  name: "order",
  initialState,
  reducers: {
    clearCurrentOrder: (state) => {
      state.currentOrder = null;
      state.error = null;
    },
    clearOrderError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createCustomerOrder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createCustomerOrder.fulfilled, (state, action) => {
        state.loading = false;
        state.currentOrder = action.payload;
      })
      .addCase(createCustomerOrder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Could not create your order.";
      });
  },
});

export const { clearCurrentOrder, clearOrderError } = orderSlice.actions;
export default orderSlice.reducer;
