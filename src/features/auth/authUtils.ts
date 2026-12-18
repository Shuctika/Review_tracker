
import type { NavigateFunction } from "react-router-dom";
import { clearSession } from "./session";

export const logout = (navigate: NavigateFunction) => {
  clearSession();
  window.location.replace("/");
};
