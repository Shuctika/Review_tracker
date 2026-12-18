
import { supabase } from "../../lib/supabase/client";
import type { Employee } from "../auth/types";
import {
  getReviewsForPeriod,
  type ReviewRecord,
} from "../../services/reviewService";

export interface EmployeeReview extends ReviewRecord {}

export const getEmployees = async (): Promise<Employee[]> => {
  const { data, error } = await supabase
    .from("employees")
    .select("id, full_name, email, role, created_at")
    .order("full_name");

  if (error) throw new Error(error.message);

  return data as Employee[];
};

export const getEmployeeReviews = async (
  employeeId: string,
): Promise<EmployeeReview[]> => {
  const year = String(new Date().getFullYear());

  return getReviewsForPeriod(year, "all", employeeId);
};
