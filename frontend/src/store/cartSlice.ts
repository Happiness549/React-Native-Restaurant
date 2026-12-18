
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import {
  type Cart,
  type SelectedCustomization,
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCart,
} from "../services/cartService";

interface CartState {
  cart: Cart | null;
  loading: boolean;
  error: string | null;
}

const initialState: CartState = {
  cart: null,
  loading: false,
  error: null,
};

interface ThunkConfig {
  rejectValue: string;
}

// Fetch the customer's cart
export const fetchCart = createAsyncThunk<
  Cart,
  string,
  ThunkConfig
>("cart/fetchCart", async (token, { rejectWithValue }) => {
  try {
    return await getCart(token);
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Could not load cart."
    );
  }
});

// Add a menu item to the cart
export const addItemToCart = createAsyncThunk<
  Cart,
  {
    token: string;
    menuItemId: string;
    quantity: number;
    selectedCustomizations: SelectedCustomization[];
  },
  ThunkConfig
>("cart/addItem", async (data, { rejectWithValue }) => {
  try {
    const { token, ...itemData } = data;
    return await addCartItem(token, itemData);
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Could not add item."
    );
  }
});

// Update cart item quantity or customizations
export const changeCartItem = createAsyncThunk<
  Cart,
  {
    token: string;
    itemId: string;
    quantity?: number;
    selectedCustomizations?: SelectedCustomization[];
  },
  ThunkConfig
>("cart/updateItem", async (data, { rejectWithValue }) => {
  try {
    const { token, itemId, ...updates } = data;
    return await updateCartItem(token, itemId, updates);
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Could not update item."
    );
  }
});

// Remove one item
export const deleteCartItem = createAsyncThunk<
  Cart,
  {
    token: string;
    itemId: string;
  },
  ThunkConfig
>("cart/removeItem", async ({ token, itemId }, { rejectWithValue }) => {
  try {
    return await removeCartItem(token, itemId);
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Could not remove item."
    );
  }
});

// Clear the entire cart
export const emptyCart = createAsyncThunk<
  Cart,
  string,
  ThunkConfig
>("cart/clearCart", async (token, { rejectWithValue }) => {
  try {
    return await clearCart(token);
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Could not clear cart."
    );
  }
});

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    clearCartError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        state.cart = action.payload;
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Could not load cart.";
      })

      .addCase(addItemToCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addItemToCart.fulfilled, (state, action) => {
        state.loading = false;
        state.cart = action.payload;
      })
      .addCase(addItemToCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Could not add item.";
      })

      .addCase(changeCartItem.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(changeCartItem.fulfilled, (state, action) => {
        state.loading = false;
        state.cart = action.payload;
      })
      .addCase(changeCartItem.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Could not update item.";
      })

      .addCase(deleteCartItem.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteCartItem.fulfilled, (state, action) => {
        state.loading = false;
        state.cart = action.payload;
      })
      .addCase(deleteCartItem.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Could not remove item.";
      })

      .addCase(emptyCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(emptyCart.fulfilled, (state, action) => {
        state.loading = false;
        state.cart = action.payload;
      })
      .addCase(emptyCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Could not clear cart.";
      });
  },
});

export const { clearCartError } = cartSlice.actions;

export default cartSlice.reducer;
