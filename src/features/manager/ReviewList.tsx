
import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Rating,
  Typography,
} from "@mui/material";

import type { Employee } from "../auth/types";
import { getMonthlyReviews } from "./reviewService";

interface ReviewListProps {
  employees: Employee[];
  refreshKey: number;
}

const ReviewList = ({ employees, refreshKey }: ReviewListProps) => {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadReviews = async () => {
      try {
        setLoading(true);
        setError("");

        const month = new Date();
        const reviewMonth = `${month.getFullYear()}-${String(
          month.getMonth() + 1
        ).padStart(2, "0")}-01`;

        const data = await getMonthlyReviews(reviewMonth);
        setReviews(data ?? []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load reviews."
        );
      } finally {
        setLoading(false);
      }
    };

    loadReviews();
  }, [refreshKey]);

  if (loading) {
    return <CircularProgress />;
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (reviews.length === 0) {
    return (
      <Typography color="text.secondary">
        No reviews submitted for this month yet.
      </Typography>
    );
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      {reviews.map((review) => {
        const employee = employees.find(
          (item) => item.id === review.employee_id
        );

        const average = (
          (review.output_quality +
            review.attendance +
            review.teamwork) /
          3
        ).toFixed(1);

        return (
          <Card
            key={review.id}
            elevation={0}
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 3,
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 2,
                  mb: 3,
                }}
              >
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    {employee?.full_name ?? "Unknown Employee"}
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    Review: {review.review_month}
                  </Typography>
                </Box>

                <Typography
                  variant="h5"
                  sx={{ fontWeight: 700, color: "primary.main" }}
                >
                  {average}/5
                </Typography>
              </Box>

              {[
                {
                  label: "Output Quality",
                  value: review.output_quality,
                },
                {
                  label: "Attendance",
                  value: review.attendance,
                },
                {
                  label: "Teamwork",
                  value: review.teamwork,
                },
              ].map((score) => (
                <Box
                  key={score.label}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 1.5,
                  }}
                >
                  <Typography variant="body2">
                    {score.label}
                  </Typography>

                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Rating value={score.value} readOnly />
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {score.value}/5
                    </Typography>
                  </Box>
                </Box>
              ))}

              <Box
                sx={{
                  mt: 3,
                  p: 2,
                  bgcolor: "action.hover",
                  borderRadius: 2,
                }}
              >
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontWeight: 600 }}
                >
                  MANAGER FEEDBACK
                </Typography>

                <Typography variant="body2" sx={{ mt: 1 }}>
                  {review.comment}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        );
      })}
    </Box>
  );
};

export default ReviewList;
