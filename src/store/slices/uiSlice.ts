import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface UiState {
  sidebarCollapsed: boolean;
  mobileOpen: boolean;
  theme: "light" | "dark";
  primaryColor: string | null;
}

const initialState: UiState = {
  sidebarCollapsed: false,
  mobileOpen: false,
  theme: "light",
  primaryColor: null,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    // The server cannot read localStorage, so the first render must use the
    // defaults above. Dispatch this after mount, or hydration fails.
    restorePreferences: (state) => {
      state.theme = localStorage.getItem("theme") === "dark" ? "dark" : "light";
      state.primaryColor = localStorage.getItem("primaryColor");
    },
    toggleSidebar: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setMobileOpen: (state, action: PayloadAction<boolean>) => {
      state.mobileOpen = action.payload;
    },
    setTheme: (state, action: PayloadAction<"light" | "dark">) => {
      state.theme = action.payload;
      if (typeof window !== "undefined") {
        localStorage.setItem("theme", action.payload);
      }
    },
    setPrimaryColor: (state, action: PayloadAction<string | null>) => {
      state.primaryColor = action.payload;
      if (typeof window !== "undefined") {
        if (action.payload) {
          localStorage.setItem("primaryColor", action.payload);
        } else {
          localStorage.removeItem("primaryColor");
        }
      }
    },
  },
});

export const {
  restorePreferences,
  toggleSidebar,
  setMobileOpen,
  setTheme,
  setPrimaryColor,
} = uiSlice.actions;
export default uiSlice.reducer;
