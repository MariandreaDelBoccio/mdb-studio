import { createContext, useContext } from "react";

export const ScrollVelocityContext = createContext(0);

export function useScrollVelocity() {
  return useContext(ScrollVelocityContext);
}
