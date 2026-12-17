
import { supabase } from "../../lib/supabase/client";

export interface CreateReviewDto {
  employeeId: string;
  managerId: string;
  reviewMonth: string;
  outputQuality: number;
  attendance: number;
  teamwork: number;
  comment: string;
}

export const getMonthlyReviews = async (reviewMonth: string) => {
  const { data, error } = await supabase
    .from("performance_reviews")
    .select("*")
    .eq("review_month", reviewMonth);

  if (error) throw new Error(error.message);

  return data;
};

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
