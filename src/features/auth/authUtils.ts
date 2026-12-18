
import { clearSession } from "./session";

export const PENDING_REMINDER_PREFIX = "crystal_pending_review_reminder:";

const clearPendingReviewReminders = () => {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PENDING_REMINDER_PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage errors.
  }
};

export const logout = () => {
  clearPendingReviewReminders();
  clearSession();
  window.location.replace("/");
};
