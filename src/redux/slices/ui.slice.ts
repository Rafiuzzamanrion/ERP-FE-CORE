import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { ModuleCode } from "@/types/roles";

interface UiState {
  /** What somebody picked in the module switcher. Null is the company's first module. */
  module: ModuleCode | null;
}

const initialState: UiState = { module: null };

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setModule: (state, action: PayloadAction<ModuleCode | null>) => {
      state.module = action.payload;
    },
  },
});

export const { setModule } = uiSlice.actions;
export default uiSlice.reducer;
