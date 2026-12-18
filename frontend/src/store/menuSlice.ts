
// frontend/src/store/menuSlice.ts

import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";

import {
  Category,
  MenuItem,
  getCategories,
  getMenuItems,
} from "../services/menuService";

interface MenuState {
  categories: Category[];
  menuItems: MenuItem[];
  selectedCategory: string;
  searchQuery: string;
  loading: boolean;
  error: string | null;
}

const initialState: MenuState = {
  categories: [],
  menuItems: [],
  selectedCategory: "All",
  searchQuery: "",
  loading: false,
  error: null,
};

export const fetchMenu = createAsyncThunk<
  { categories: Category[]; menuItems: MenuItem[] },
  void,
  { rejectValue: string }
>("menu/fetchMenu", async (_, { rejectWithValue }) => {
  try {
    const [categories, menuItems] = await Promise.all([
      getCategories(),
      getMenuItems(),
    ]);

    return { categories, menuItems };
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Could not load menu."
    );
  }
});

const menuSlice = createSlice({
  name: "menu",
  initialState,
  reducers: {
    setSelectedCategory: (state, action: PayloadAction<string>) => {
      state.selectedCategory = action.payload;
    },
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    clearMenuFilters: (state) => {
      state.selectedCategory = "All";
      state.searchQuery = "";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMenu.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMenu.fulfilled, (state, action) => {
        state.loading = false;
        state.categories = action.payload.categories;
        state.menuItems = action.payload.menuItems;
      })
      .addCase(fetchMenu.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Could not load menu.";
      });
  },
});

export const {
  setSelectedCategory,
  setSearchQuery,
  clearMenuFilters,
} = menuSlice.actions;

export default menuSlice.reducer;
