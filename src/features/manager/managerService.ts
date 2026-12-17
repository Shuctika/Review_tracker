
import { supabase } from "../../lib/supabase/client";
import { getEmployees } from "../auth/employeeService";

export const getManagerDashboardData = async () => {
  const employees = await getEmployees();

  const employeeList = employees.filter(
    (employee) => employee.role === "employee"
  );

  const now = new Date();

  const reviewMonth = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    "01",
  ].join("-");

  const { data: reviews, error } = await supabase
    .from("performance_reviews")
    .select(
      "employee_id, output_quality, attendance, teamwork"
    )
    .eq("review_month", reviewMonth);

  if (error) {
    throw new Error(error.message);
  }

  const completedEmployeeIds = new Set(
    (reviews ?? []).map((review) => review.employee_id)
  );

  const completedReviews = completedEmployeeIds.size;

  const pendingReviews = Math.max(
    employeeList.length - completedReviews,
    0
  );

  const totalScore = (reviews ?? []).reduce(
    (total, review) =>
      total +
      review.output_quality +
      review.attendance +
      review.teamwork,
    0
  );

  const averageScore =
    reviews && reviews.length > 0
      ? Number((totalScore / (reviews.length * 3)).toFixed(1))
      : 0;

  return {
    employees: employeeList,
    totalEmployees: employeeList.length,
    completedReviews,
    pendingReviews,
    averageScore,
    completedEmployeeIds,
  };
};


export const getMonthlyPerformanceTrends = async () => {
  const now = new Date();

  const startDate = new Date(
    now.getFullYear(),
    now.getMonth() - 5,
    1
  );

  const formatMonth = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;

  const { data, error } = await supabase
    .from("performance_reviews")
    .select(
      "review_month, output_quality, attendance, teamwork"
    )
    .gte("review_month", formatMonth(startDate))
    .lte("review_month", formatMonth(now))
    .order("review_month", { ascending: true });

  if (error) throw new Error(error.message);

  const monthlyGroups = new Map<
    string,
    {
      outputQuality: number;
      attendance: number;
      teamwork: number;
      count: number;
    }
  >();

  (data ?? []).forEach((review) => {
    const month = review.review_month;

    const scores = monthlyGroups.get(month) ?? {
      outputQuality: 0,
      attendance: 0,
      teamwork: 0,
      count: 0,
    };

    scores.outputQuality += review.output_quality;
    scores.attendance += review.attendance;
    scores.teamwork += review.teamwork;
    scores.count += 1;

    monthlyGroups.set(month, scores);
  });

  return Array.from(monthlyGroups.entries()).map(
    ([month, scores]) => ({
      month: new Date(`${month}T00:00:00`).toLocaleDateString(
        "en-IN",
        { month: "short", year: "2-digit" }
      ),
      outputQuality: Number(
        (scores.outputQuality / scores.count).toFixed(1)
      ),
      attendance: Number(
        (scores.attendance / scores.count).toFixed(1)
      ),
      teamwork: Number(
        (scores.teamwork / scores.count).toFixed(1)
      ),
    })
  );
};

