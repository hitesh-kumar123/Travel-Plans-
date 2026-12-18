import { createContext, useContext } from "react";

export const Saved = createContext(null);

export function useSavedPlaces() {
  return useContext(Saved);
}
