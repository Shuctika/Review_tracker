import { supabase } from "../lib/supabase/client";

export interface CreateReviewDto {
  employeeId: string;
  managerId: string;
  reviewMonth: string;
  outputQuality: number;
  attendance: number;
  teamwork: number;
  comment: string;
}

export interface ReviewRecord {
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

export interface ReviewQueryOptions {
  year: string;
  month: string;
  page?: number;
  pageSize?: number;
  employeeId?: string;
}

export interface PaginatedReviews {
  reviews: ReviewRecord[];
  totalCount: number;
}

const reviewColumns =
  "id, employee_id, manager_id, review_month, output_quality, attendance, teamwork, comment, ai_assisted, created_at";

export const createReview = async (review: CreateReviewDto) => {
  const { data, error } = await supabase
    .from("performance_reviews")
    .insert({
      employee_id: review.employeeId,
      manager_id: review.managerId,
      review_month: review.reviewMonth,
      output_quality: review.outputQuality,
      attendance: review.attendance,
      teamwork: review.teamwork,
      comment: review.comment,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  return data;
};

// Shared query for both Manager and Employee review history.


export const getReviews = async ({
  year,
  month,
  page = 1,
  pageSize = 10,
  employeeId,
}: ReviewQueryOptions): Promise<PaginatedReviews> => {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("performance_reviews")
    .select(reviewColumns, { count: "exact" })
    .order("review_month", { ascending: false });

  // Filter by year when selected.
  if (year !== "all") {
    query = query
      .gte("review_month", `${year}-01-01`)
      .lt("review_month", `${Number(year) + 1}-01-01`);
  }

  // Filter by month, including across all years.
  if (month !== "all") {
    query = query.eq("review_month_number", Number(month));
  }

  // Filter employee when requested.
  if (employeeId) {
    query = query.eq("employee_id", employeeId);
  }

  // Server-side pagination for every filter combination.
  const { data, error, count } = await query.range(from, to);

  if (error) throw new Error(error.message);

  return {
    reviews: (data ?? []) as ReviewRecord[],
    totalCount: count ?? 0,
  };
};



// Fetches all records for dashboard calculations, not history pagination.
// Current prototype size: 20 employees, at most 240 reviews per year.

export const getReviewsForPeriod = async (
  year: string,
  month: string,
  employeeId?: string,
): Promise<ReviewRecord[]> => {
  let query = supabase
    .from("performance_reviews")
    .select(reviewColumns)
    .order("review_month", { ascending: true });

  // Apply year filter only when a specific year is selected.
  if (year !== "all") {
    query = query
      .gte("review_month", `${year}-01-01`)
      .lte("review_month", `${year}-12-01`);
  }

  // Apply employee filter.
  if (employeeId) {
    query = query.eq("employee_id", employeeId);
  }

  const { data, error } = await query.range(0, 999);

  if (error) throw new Error(error.message);

  let reviews = (data ?? []) as ReviewRecord[];

  // Apply month filter.
  if (month !== "all") {
    reviews = reviews.filter(
      (review) => review.review_month.slice(5, 7) === month,
    );
  }

  return reviews;
};


export const getAvailableReviewYears = async (): Promise<string[]> => {
  const { data, error } = await supabase
    .from("performance_reviews")
    .select("review_month")
    .order("review_month", { ascending: false });

  if (error) throw new Error(error.message);

  const years = new Set(
    (data ?? []).map((review) => review.review_month.slice(0, 4)),
  );

  // Always include the current year so new reviews can be submitted.
  years.add(String(new Date().getFullYear()));

  return [...years].sort((a, b) => b.localeCompare(a));
};