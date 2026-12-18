
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Paper,
  Rating,
  TextField,
  Typography,
} from "@mui/material";

import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

import type { Employee } from "../auth/types";

import {
  getReviews,
  type ReviewRecord,
} from "../../services/reviewService";

import {
  getDashboardInsights,
  type DashboardEmployeeInsight,
} from "../../services/insightService";

import ReviewFilters, {
  type SortOrder,
} from "../../components/ReviewFilters";
import ReviewPagination from "../../components/ReviewPagination";
import ReviewForm from "./ReviewForm";

interface ReviewListProps {
  employees: Employee[];
  managerId: string;
  reviewMonth: string;
  refreshKey: number;
  years: string[];
  selectedYear: string;
  selectedMonth: string;
  onYearChange: (year: string) => void;
  onMonthChange: (month: string) => void;
  onReviewSuccess: () => void;
}

type StatusFilter = "all" | "reviewed" | "pending";

const PAGE_SIZE = 8;

const getInsightKey = (employeeId: string, month: string) =>
  `${employeeId}:${month.slice(0, 7)}`;

const getAverageRating = (review: ReviewRecord) =>
  (review.output_quality + review.attendance + review.teamwork) / 3;

const ReviewList = ({
  employees,
  managerId,
  reviewMonth,
  refreshKey,
  years,
  selectedYear,
  selectedMonth,
  onYearChange,
  onMonthChange,
  onReviewSuccess,
}: ReviewListProps) => {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);

  const [insights, setInsights] = useState<
    Record<string, DashboardEmployeeInsight>
  >({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [insightError, setInsightError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("name_asc");

  const [page, setPage] = useState(1);

  const [selectedEmployee, setSelectedEmployee] =
    useState<Employee | null>(null);

  const [selectedReview, setSelectedReview] =
    useState<ReviewRecord | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  // Reset pagination when filters change.

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, sortOrder, selectedYear, selectedMonth]);

  // Load reviews and existing AI insights.

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      setLoading(true);
      setError("");
      setInsightError("");

      try {
        const result = await getReviews({
          year: selectedYear,
          month: selectedMonth,
          page: 1,
          pageSize: 1000,
        });

        if (!active) return;

        setReviews(result.reviews);

        // Load only previously generated insights.
        // This never generates a new AI insight.

        try {
          const period = selectedMonth === "all" ? "year" : "month";

          const start =
            period === "year"
              ? `${selectedYear}-01-01`
              : `${selectedYear}-${selectedMonth.padStart(2, "0")}-01`;

          const insightResult = await getDashboardInsights(
            period,
            start,
          );

          if (!active) return;

          const insightMap: Record<
            string,
            DashboardEmployeeInsight
          > = {};

          insightResult.employee_insights.forEach((item) => {
            const key = getInsightKey(
              item.employee_id,
              item.insight_month,
            );

            insightMap[key] = item;
          });

          setInsights(insightMap);
        } catch (err) {
          if (!active) return;

          setInsights({});

          setInsightError(
            err instanceof Error
              ? err.message
              : "Unable to load saved AI insights.",
          );
        }
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load reviews.",
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, [selectedYear, selectedMonth, refreshKey]);

  // Get the latest review for each employee.

  const latestReviewsByEmployee = useMemo(() => {
    const sorted = [...reviews].sort((a, b) =>
      b.review_month.localeCompare(a.review_month),
    );

    const map = new Map<string, ReviewRecord>();

    sorted.forEach((review) => {
      if (!map.has(review.employee_id)) {
        map.set(review.employee_id, review);
      }
    });

    return map;
  }, [reviews]);

  // Search, status filtering, and sorting.

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();

    return employees
      .filter((employee) => {
        const reviewed = latestReviewsByEmployee.has(employee.id);

        const matchesSearch =
          !query ||
          employee.full_name.toLowerCase().includes(query) ||
          employee.email.toLowerCase().includes(query);

        const matchesStatus =
          statusFilter === "all" ||
          (statusFilter === "reviewed" && reviewed) ||
          (statusFilter === "pending" && !reviewed);

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        if (sortOrder === "rating_asc" || sortOrder === "rating_desc") {
          const reviewA = latestReviewsByEmployee.get(a.id);
          const reviewB = latestReviewsByEmployee.get(b.id);

          if (!reviewA && !reviewB) {
            return a.full_name.localeCompare(b.full_name, undefined, {
              sensitivity: "base",
            });
          }

          if (!reviewA) return 1;
          if (!reviewB) return -1;

          const ratingDiff =
            getAverageRating(reviewA) - getAverageRating(reviewB);

          if (ratingDiff !== 0) {
            return sortOrder === "rating_asc" ? ratingDiff : -ratingDiff;
          }
        }

        const nameDiff = a.full_name.localeCompare(b.full_name, undefined, {
          sensitivity: "base",
        });

        return sortOrder === "name_desc" ? -nameDiff : nameDiff;
      });
  }, [
    employees,
    latestReviewsByEmployee,
    search,
    statusFilter,
    sortOrder,
  ]);

  const paginatedEmployees = filteredEmployees.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  // Dialog actions.

  const openReviewForm = (employee: Employee) => {
    setSelectedEmployee(employee);
    setFormOpen(true);
  };

  const openReviewDetails = (employee: Employee) => {
    const review = latestReviewsByEmployee.get(employee.id);

    if (!review) return;

    setSelectedEmployee(employee);
    setSelectedReview(review);
    setDetailsOpen(true);
  };

  const closeReviewForm = () => {
    setFormOpen(false);
    setSelectedEmployee(null);
  };

  const closeReviewDetails = () => {
    setDetailsOpen(false);
    setSelectedEmployee(null);
    setSelectedReview(null);
  };

  const handleReviewSuccess = () => {
    setFormOpen(false);
    setSelectedEmployee(null);
    onReviewSuccess();
  };

  // Formatting.

  const formatReviewMonth = (value: string) =>
    new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });

  const selectedAverage = selectedReview
    ? getAverageRating(selectedReview).toFixed(1)
    : "0.0";

  const selectedInsight =
    selectedEmployee && selectedReview
      ? insights[
      getInsightKey(
        selectedEmployee.id,
        selectedReview.review_month,
      )
      ]
      : undefined;

  const showingFrom =
    filteredEmployees.length === 0
      ? 0
      : (page - 1) * PAGE_SIZE + 1;

  const showingTo = Math.min(
    page * PAGE_SIZE,
    filteredEmployees.length,
  );

  return (
    <Paper
      elevation={0}
      sx={{
        height: "calc(100dvh - 100px)",
        display: "flex",
        flexDirection: "column",
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 2.5,
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          p: 1.5,
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minHeight: 0,
        }}
      >
        {/* Header */}

        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 1,
            mb: 1.5,
          }}
        >
          <Box>
            <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
              Employee Reviews
            </Typography>

            <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
              Submit reviews and view performance feedback and AI insights.
            </Typography>
          </Box>

          <Chip
            size="small"
            label={`${filteredEmployees.length} employees`}
            sx={{ fontSize: 10.5, fontWeight: 600 }}
          />
        </Box>

        {/* Filters */}

        <ReviewFilters
          years={years}
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
          onYearChange={onYearChange}
          onMonthChange={onMonthChange}
          sortOrder={sortOrder}
          onSortOrderChange={setSortOrder}
        />

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1.5,
            mt: 1.5,
            mb: 1.5,
          }}
        >
          <TextField
            size="small"
            placeholder="Search employee by name or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{
              flex: 1,
              minWidth: 220,
              "& .MuiInputBase-input": { fontSize: 12 },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon
                      sx={{ fontSize: 18, color: "text.secondary" }}
                    />
                  </InputAdornment>
                ),
              },
            }}
          />

          <Box sx={{ display: "flex", gap: 0.75 }}>
            {(
              [
                ["all", "All"],
                ["reviewed", "Reviewed"],
                ["pending", "Pending"],
              ] as const
            ).map(([value, label]) => (
              <Button
                key={value}
                size="small"
                variant={
                  statusFilter === value ? "contained" : "outlined"
                }
                onClick={() => setStatusFilter(value)}
                sx={{
                  minWidth: 76,
                  px: 1.5,
                  py: 0.5,
                  fontSize: 11,
                  textTransform: "none",
                  borderRadius: 1.5,
                }}
              >
                {label}
              </Button>
            ))}
          </Box>
        </Box>

        {/* Main content */}

        {loading ? (
          <Box sx={{ flex: 1, display: "grid", placeItems: "center" }}>
            <CircularProgress size={26} />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : filteredEmployees.length === 0 ? (
          <Box
            sx={{
              flex: 1,
              display: "grid",
              placeItems: "center",
              textAlign: "center",
            }}
          >
            <Box>
              <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                No employees found
              </Typography>

              <Typography
                sx={{
                  mt: 0.5,
                  fontSize: 11,
                  color: "text.secondary",
                }}
              >
                Try changing your search or status filter.
              </Typography>
            </Box>
          </Box>
        ) : (
          <>
            {insightError && (
              <Alert severity="warning" sx={{ mb: 1, fontSize: 11 }}>
                Reviews loaded, but saved AI insights could not be loaded:
                {" "}{insightError}
              </Alert>
            )}

            {/* Table header */}

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr) auto",
                  sm: "minmax(0, 1fr) 160px 105px 80px",
                },
                gap: 1,
                alignItems: "center",
                px: 1.25,
                py: 1,
                bgcolor: "#F7F9FC",
                borderRadius: 1.5,
                flexShrink: 0,
              }}
            >
              <Typography
                sx={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: "text.secondary",
                }}
              >
                EMPLOYEE
              </Typography>

              <Typography
                sx={{
                  display: { xs: "none", sm: "block" },
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: "text.secondary",
                }}
              >
                RATING
              </Typography>

              <Typography
                sx={{
                  display: { xs: "none", sm: "block" },
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: "text.secondary",
                }}
              >
                STATUS
              </Typography>

              <Typography
                sx={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: "text.secondary",
                  textAlign: "center",
                }}
              >
                ACTION
              </Typography>
            </Box>

            {/* Employee rows */}

            <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
              {paginatedEmployees.map((employee) => {
                const review = latestReviewsByEmployee.get(employee.id);
                const reviewed = Boolean(review);
                const averageRating = review ? getAverageRating(review) : null;

                return (
                  <Box
                    key={employee.id}
                    sx={{
                      borderBottom: "1px solid",
                      borderColor: "divider",
                    }}
                  >
                    <Box
                      onClick={() =>
                        reviewed
                          ? openReviewDetails(employee)
                          : openReviewForm(employee)
                      }
                      sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "minmax(0, 1fr) auto",
                          sm: "minmax(0, 1fr) 160px 105px 80px",
                        },
                        gap: 1,
                        alignItems: "center",
                        px: 1.25,
                        py: 0.9,
                        minHeight: 52,
                        cursor: "pointer",
                        "&:hover": { bgcolor: "#F8FAFD" },
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1.25,
                          minWidth: 0,
                        }}
                      >
                        <Avatar
                          sx={{
                            width: 32,
                            height: 32,
                            fontSize: 13,
                            fontWeight: 700,
                            bgcolor: "#EAF0FF",
                            color: "#356AE6",
                          }}
                        >
                          {employee.full_name.charAt(0).toUpperCase()}
                        </Avatar>

                        <Box sx={{ minWidth: 0 }}>
                          <Typography noWrap sx={{ fontSize: 13, fontWeight: 650 }}>
                            {employee.full_name}
                          </Typography>

                          <Typography
                            noWrap
                            sx={{ fontSize: 11.5, color: "text.secondary" }}
                          >
                            {employee.email}
                          </Typography>

                          {averageRating !== null && (
                            <Box
                              sx={{
                                display: { xs: "flex", sm: "none" },
                                alignItems: "center",
                                gap: 0.5,
                                mt: 0.25,
                              }}
                            >
                              <Rating
                                value={averageRating}
                                precision={0.1}
                                readOnly
                                size="small"
                                sx={{ fontSize: 14 }}
                              />
                              <Typography
                                sx={{
                                  fontSize: 11.5,
                                  fontWeight: 650,
                                  color: "text.secondary",
                                }}
                              >
                                {averageRating.toFixed(1)}/5
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      </Box>

                      <Box
                        sx={{
                          display: { xs: "none", sm: "flex" },
                          alignItems: "center",
                          gap: 0.75,
                        }}
                      >
                        {averageRating !== null ? (
                          <>
                            <Rating
                              value={averageRating}
                              precision={0.1}
                              readOnly
                              size="small"
                              sx={{ fontSize: 16 }}
                            />
                            <Typography
                              sx={{
                                fontSize: 12.5,
                                fontWeight: 650,
                                color: "text.primary",
                              }}
                            >
                              {averageRating.toFixed(1)}/5
                            </Typography>
                          </>
                        ) : (
                          <Typography
                            sx={{ fontSize: 12.5, color: "text.secondary" }}
                          >
                            —
                          </Typography>
                        )}
                      </Box>

                      <Box sx={{ display: { xs: "none", sm: "block" } }}>
                        <Chip
                          size="small"
                          label={reviewed ? "Reviewed" : "Pending"}
                          color={reviewed ? "success" : "warning"}
                          variant="outlined"
                          sx={{ height: 23, fontSize: 11 }}
                        />
                      </Box>

                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "center",
                        }}
                      >
                        <IconButton
                          size="small"
                          color="primary"
                          aria-label={
                            reviewed ? "View review" : "Submit review"
                          }
                          onClick={(event) => {
                            event.stopPropagation();

                            reviewed
                              ? openReviewDetails(employee)
                              : openReviewForm(employee);
                          }}
                        >
                          {reviewed ? (
                            <VisibilityOutlinedIcon sx={{ fontSize: 19 }} />
                          ) : (
                            <RateReviewOutlinedIcon sx={{ fontSize: 19 }} />
                          )}
                        </IconButton>
                      </Box>
                    </Box>
                  </Box>
                );
              })}
            </Box>

            {/* Pagination */}

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 1,
                mt: 1,
                pt: 1.25,
                pb: 0.5,
                minHeight: 52,
                flexShrink: 0,
                borderTop: "1px solid",
                borderColor: "divider",
              }}
            >
              <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
                Showing {showingFrom}–{showingTo} of {filteredEmployees.length}
              </Typography>

              <ReviewPagination
                page={page}
                totalCount={filteredEmployees.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
                compact
              />
            </Box>
          </>
        )}
      </Box>

      {/* Submit Review Dialog */}

      <Dialog
        open={formOpen}
        onClose={closeReviewForm}
        fullWidth
        maxWidth="sm"
        slotProps={{
          paper: { sx: { borderRadius: 2.5 } },
        }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 14,
            fontWeight: 700,
            pb: 1,
          }}
        >
          Submit Performance Review

          <IconButton size="small" onClick={closeReviewForm}>
            <CloseOutlinedIcon sx={{ fontSize: 19 }} />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 2 }}>
          {selectedEmployee && (
            <ReviewForm
              employee={selectedEmployee}
              managerId={managerId}
              reviewMonth={reviewMonth}
              onSuccess={handleReviewSuccess}
              onCancel={closeReviewForm}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Review Details Dialog */}

      <Dialog
        open={detailsOpen}
        onClose={closeReviewDetails}
        fullWidth
        maxWidth="sm"
        slotProps={{
          paper: { sx: { borderRadius: 2.5 } },
        }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 14,
            fontWeight: 700,
            pb: 1,
          }}
        >
          Review Details

          <IconButton size="small" onClick={closeReviewDetails}>
            <CloseOutlinedIcon sx={{ fontSize: 19 }} />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 2 }}>
          {selectedEmployee && selectedReview && (
            <Box>
              {/* Employee information */}

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 2,
                  mb: 2,
                }}
              >
                <Box>
                  <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
                    {selectedEmployee.full_name}
                  </Typography>

                  <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
                    {selectedEmployee.email}
                  </Typography>

                  <Typography
                    sx={{
                      mt: 0.5,
                      fontSize: 11,
                      color: "text.secondary",
                    }}
                  >
                    {formatReviewMonth(selectedReview.review_month)}
                  </Typography>
                </Box>

                <Box sx={{ textAlign: "center" }}>
                  <Typography
                    sx={{
                      fontSize: 21,
                      fontWeight: 750,
                      color: "primary.main",
                    }}
                  >
                    {selectedAverage}/5
                  </Typography>

                  <Typography sx={{ fontSize: 10, color: "text.secondary" }}>
                    Overall score
                  </Typography>
                </Box>
              </Box>

              {/* Review scores */}

              {[
                {
                  label: "Output Quality",
                  value: selectedReview.output_quality,
                },
                {
                  label: "Attendance",
                  value: selectedReview.attendance,
                },
                {
                  label: "Teamwork",
                  value: selectedReview.teamwork,
                },
              ].map((score) => (
                <Box
                  key={score.label}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    py: 1.25,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Typography sx={{ fontSize: 12, fontWeight: 600 }}>
                    {score.label}
                  </Typography>

                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Rating value={score.value} readOnly size="small" />

                    <Typography sx={{ fontSize: 11.5, fontWeight: 700 }}>
                      {score.value}/5
                    </Typography>
                  </Box>
                </Box>
              ))}

              {/* Manager feedback */}

              <Box
                sx={{
                  mt: 2,
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: "action.hover",
                }}
              >
                <Typography
                  sx={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: "text.secondary",
                  }}
                >
                  MANAGER FEEDBACK
                </Typography>

                <Typography
                  sx={{ mt: 0.75, fontSize: 12, lineHeight: 1.6 }}
                >
                  {selectedReview.comment}
                </Typography>
              </Box>

              {/* Previously generated AI insight */}

              {selectedInsight && (
                <Box
                  sx={{
                    mt: 2,
                    p: 1.5,
                    borderRadius: 2,
                    border: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1,
                      mb: 1,
                    }}
                  >
                    <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
                      AI Performance Insight
                    </Typography>

                    <Chip
                      size="small"
                      color="success"
                      label="Generated"
                      sx={{ height: 22, fontSize: 10 }}
                    />
                  </Box>

                  <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
                    {selectedInsight.insight.headline}
                  </Typography>

                  <Typography
                    sx={{
                      mt: 0.75,
                      fontSize: 12,
                      lineHeight: 1.7,
                      color: "text.secondary",
                    }}
                  >
                    {selectedInsight.insight.summary}
                  </Typography>

                  <Typography
                    sx={{ mt: 1.5, fontSize: 12, fontWeight: 700 }}
                  >
                    Strengths
                  </Typography>

                  {selectedInsight.insight.strengths.map((item, index) => (
                    <Typography
                      key={index}
                      sx={{ mt: 0.5, fontSize: 11.5 }}
                    >
                      • {item}
                    </Typography>
                  ))}

                  <Typography
                    sx={{ mt: 1.5, fontSize: 12, fontWeight: 700 }}
                  >
                    Areas to Work On
                  </Typography>

                  {selectedInsight.insight.areas_to_work_on.map(
                    (item, index) => (
                      <Box key={index} sx={{ mt: 1 }}>
                        <Typography sx={{ fontSize: 11.5, fontWeight: 650 }}>
                          {item.area}
                        </Typography>

                        <Typography
                          sx={{ fontSize: 11.5, color: "text.secondary" }}
                        >
                          {item.detail}
                        </Typography>

                        <Typography sx={{ mt: 0.25, fontSize: 11.5 }}>
                          Suggested action: {item.suggested_action}
                        </Typography>
                      </Box>
                    ),
                  )}

                  <Typography
                    sx={{ mt: 1.5, fontSize: 12, fontWeight: 700 }}
                  >
                    Manager Talking Points
                  </Typography>

                  {selectedInsight.insight.talking_points.map(
                    (item, index) => (
                      <Typography
                        key={index}
                        sx={{ mt: 0.5, fontSize: 11.5 }}
                      >
                        • {item}
                      </Typography>
                    ),
                  )}
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </Paper>
  );
};

export default ReviewList;
