import { configureStore, createSlice } from "@reduxjs/toolkit";

const tripShareSlice = createSlice({
  name: "tripShare",
  initialState: {
    activeShare: null
  },
  reducers: {
    setShare(state, action) {
      state.activeShare = action.payload;
    },
    clearShare(state) {
      state.activeShare = null;
    }
  }
});

export const { setShare, clearShare } = tripShareSlice.actions;

export const store = configureStore({
  reducer: {
    tripShare: tripShareSlice.reducer
  }
});
