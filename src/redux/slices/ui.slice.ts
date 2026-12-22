import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface UiState {
  /** A hue from 0 to 359, or null for the brand colour. */
  accentHue: number | null;
}

const initialState: UiState = { accentHue: null };

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setAccentHue: (state, action: PayloadAction<number | null>) => {
      state.accentHue = action.payload;
    },
  },
});

export const { setAccentHue } = uiSlice.actions;
export default uiSlice.reducer;
