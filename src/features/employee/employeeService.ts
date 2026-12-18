
import { supabase } from "../../lib/supabase/client";
import type { Employee } from "../auth/types";
import {
  getReviewsForPeriod,
  type ReviewRecord,
} from "../../services/reviewService";
import {
  generateInsight,
  getDashboardInsights,
  type AreaToWorkOn,
  type InsightFacts,
  type InsightStatus,
} from "../../services/insightService";

export interface EmployeeReview extends ReviewRecord {}

export interface EmployeeSafeInsight {
  employee_id: string;
  insight_month: string;
  status: InsightStatus;
  facts: InsightFacts;
  headline: string;
  employee_summary: string;
  strengths: string[];
  areas_to_work_on: AreaToWorkOn[];
  created_at: string;
}

const EMPLOYEES_CACHE_TTL_MS = 60_000;
let employeesCache: {
  data?: Employee[];
  promise?: Promise<Employee[]>;
  timestamp: number;
} | null = null;

export const getEmployees = async (): Promise<Employee[]> => {
  const now = Date.now();

  if (employeesCache?.data && now - employeesCache.timestamp < EMPLOYEES_CACHE_TTL_MS) {
    return employeesCache.data;
  }

  if (employeesCache?.promise) {
    return employeesCache.promise;
  }

  const request = (async (): Promise<Employee[]> => {
    const { data, error } = await supabase
      .from("employees")
      .select("id, full_name, email, role, created_at")
      .order("full_name");

    if (error) {
      employeesCache = null;
      throw new Error(error.message);
    }

    const employees = data as Employee[];
    employeesCache = { data: employees, timestamp: Date.now() };
    return employees;
  })();

  employeesCache = { promise: request, timestamp: now };
  return request;
};

export const getEmployeeReviews = async (
  employeeId: string,
): Promise<EmployeeReview[]> => {
  const year = String(new Date().getFullYear());

  return getReviewsForPeriod(year, "all", employeeId);
};

// Loads only the logged-in employee's AI insights and strips manager-only fields
// (summary, concerns, talking_points) before returning data to the UI.
export const getEmployeeInsights = async (
  employeeId: string,
  years: string[],
): Promise<EmployeeSafeInsight[]> => {
  const uniqueYears = Array.from(
    new Set(years.length > 0 ? years : [String(new Date().getFullYear())]),
  );

  const responses = await Promise.all(
    uniqueYears.map((year) => getDashboardInsights("year", `${year}-01-01`)),
  );

  const byMonth = new Map<string, EmployeeSafeInsight>();

  responses.forEach((response) => {
    response.employee_insights
      .filter((item) => item.employee_id === employeeId)
      .forEach((item) => {
        byMonth.set(item.insight_month, {
          employee_id: item.employee_id,
          insight_month: item.insight_month,
          status: item.status,
          facts: item.facts,
          headline: item.insight.headline,
          employee_summary: item.insight.employee_summary,
          strengths: item.insight.strengths,
          areas_to_work_on: item.insight.areas_to_work_on,
          created_at: item.created_at,
        });
      });
  });

  return Array.from(byMonth.values()).sort((a, b) =>
    b.insight_month.localeCompare(a.insight_month),
  );
};

// Allows an employee to independently generate (or retrieve cached) AI insight
// for a reviewed month while exposing only employee-safe fields to the UI.
export const generateEmployeeInsight = async (
  employeeId: string,
  reviewMonth: string,
): Promise<EmployeeSafeInsight> => {
  const result = await generateInsight(employeeId, reviewMonth);
  const record = result.insight;

  return {
    employee_id: record.employee_id,
    insight_month: record.insight_month,
    status: record.status,
    facts: record.facts,
    headline: record.insight.headline,
    employee_summary: record.insight.employee_summary,
    strengths: record.insight.strengths,
    areas_to_work_on: record.insight.areas_to_work_on,
    created_at: record.created_at,
  };
};
