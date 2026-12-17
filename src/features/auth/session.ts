
import type { Employee } from "./types";

const SESSION_KEY = "crystal_performance_user";

export const saveSession = (user: Employee) => {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
};

export const getSession = (): Employee | null => {
  const session = localStorage.getItem(SESSION_KEY);

  if (!session) return null;

  try {
    return JSON.parse(session) as Employee;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
};

export const clearSession = () => {
  localStorage.removeItem(SESSION_KEY);
};
