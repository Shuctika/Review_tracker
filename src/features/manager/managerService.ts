import { getEmployees } from "../employee/employeeService";
import {
  getReviewsForPeriod,
  type ReviewRecord,
} from "../../services/reviewService";
import { getDashboardInsights, type DashboardInsights, type ReportPeriod } from "../../services/insightService";

export interface ReviewPeriod {
  year: string;
  month: string;
}

const getAverage = (reviews: ReviewRecord[]) => {
  if (!reviews.length) return 0;

  const total = reviews.reduce(
    (sum, review) =>
      sum +
      review.output_quality +
      review.attendance +
      review.teamwork,
    0,
  );

  return Number((total / (reviews.length * 3)).toFixed(1));
};

export const getManagerDashboardData = async (
  period: ReviewPeriod,
) => {
  const [employees, reviews, currentMonthReviews] = await Promise.all([
    getEmployees(),
    getReviewsForPeriod(period.year, period.month),
    getReviewsForPeriod(
      String(new Date().getFullYear()),
      String(new Date().getMonth() + 1).padStart(2, "0"),
    ),
  ]);

  const employeeList = employees.filter(
    (employee) => employee.role === "employee",
  );

  const completedEmployeeIds = new Set(
    reviews.map((review) => review.employee_id),
  );

  const currentMonthReviewedEmployeeIds = new Set(
    currentMonthReviews.map((review) => review.employee_id),
  );

  const completedReviews = completedEmployeeIds.size;
  const pendingReviews = Math.max(
    employeeList.length - completedReviews,
    0,
  );

  return {
    employees: employeeList,
    totalEmployees: employeeList.length,
    completedReviews,
    pendingReviews,
    averageScore: getAverage(reviews),
    completedEmployeeIds,
    currentMonthReviewedEmployeeIds,
  };
};

export const getMonthlyPerformanceTrends = async (
  period: ReviewPeriod,
) => {
  const reviews = await getReviewsForPeriod(period.year, period.month);

  const monthlyGroups = new Map<
    string,
    {
      outputQuality: number;
      attendance: number;
      teamwork: number;
      count: number;
    }
  >();

  reviews.forEach((review) => {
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

  return Array.from(monthlyGroups.entries()).map(([month, scores]) => ({
    month: new Date(`${month}T00:00:00`).toLocaleDateString("en-IN", {
      month: "short",
      year: "2-digit",
    }),
    outputQuality: Number(
      (scores.outputQuality / scores.count).toFixed(1),
    ),
    attendance: Number((scores.attendance / scores.count).toFixed(1)),
    teamwork: Number((scores.teamwork / scores.count).toFixed(1)),
  }));
};


export const getManagerDashboardInsights = async (
  period: ReviewPeriod,
): Promise<DashboardInsights> => {
  const reportPeriod: ReportPeriod =
    period.month === "all" ? "year" : "month";

  const start =
    reportPeriod === "year"
      ? `${period.year}-01-01`
      : `${period.year}-${period.month.padStart(2, "0")}-01`;

  const result = await getDashboardInsights(reportPeriod, start);

  // Keep only the latest insight for each employee.
  const latestInsights = new Map<
    string,
    DashboardInsights["employee_insights"][number]
  >();

  result.employee_insights.forEach((insight) => {
    const existing = latestInsights.get(insight.employee_id);

    if (
      !existing ||
      insight.insight_month > existing.insight_month
    ) {
      latestInsights.set(insight.employee_id, insight);
    }
  });

  return {
    team_report: result.team_report,
    employee_insights: Array.from(latestInsights.values()),
  };
};
