
import { supabase } from "../../lib/supabase/client";
import type { Employee } from "./types";

export const getEmployees = async (): Promise<Employee[]> => {
  const { data, error } = await supabase
    .from("employees")
    .select("id, full_name, email, role, created_at")
    .order("full_name");

  if (error) {
    throw new Error(error.message);
  }

  return data as Employee[];
};


export interface EmployeeReview {
  id: string;
  employee_id: string;
  manager_id: string;
  review_month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  ai_assisted: boolean;
  created_at: string;
}

export const getEmployeeReviews = async (
  employeeId: string
): Promise<EmployeeReview[]> => {
  const { data, error } = await supabase
    .from("performance_reviews")
    .select(
      "id, employee_id, manager_id, review_month, output_quality, attendance, teamwork, comment, ai_assisted, created_at"
    )
    .eq("employee_id", employeeId)
    .order("review_month", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as EmployeeReview[];
};

