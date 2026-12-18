
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from "@mui/material";

import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

import type { Employee } from "../auth/types";

import {
  getReviews,
  type ReviewRecord,
} from "../../services/reviewService";

import {
  generateInsight,
  getDashboardInsights,
  type DashboardEmployeeInsight,
} from "../../services/insightService";

import ReviewPagination from "../../components/ReviewPagination";

interface AIInsightsProps {
  employees: Employee[];
}

type InsightFilter = "all" | "generated" | "not_generated" | "no_review";

const PAGE_SIZE = 8;

const getInsightKey = (employeeId: string, month: string) =>
  `${employeeId}:${month.slice(0, 7)}`;

const AIInsights = ({ employees }: AIInsightsProps) => {
  const today = new Date();

  const [month, setMonth] = useState(
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`,
  );

  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [insights, setInsights] = useState<
    Record<string, DashboardEmployeeInsight>
  >({});

  const [loading, setLoading] = useState(true);
  const [generatingId, setGeneratingId] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<InsightFilter>("all");
  const [page, setPage] = useState(1);

  const [selectedInsight, setSelectedInsight] =
    useState<DashboardEmployeeInsight | null>(null);

  useEffect(() => {
    setPage(1);
  }, [month, search, filter]);

  // Load reviews and existing insights for the selected month.

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const [reviewResult, insightResult] = await Promise.all([
          getReviews({
            year: month.slice(0, 4),
            month: month.slice(5, 7),
            page: 1,
            pageSize: 1000,
          }),
          getDashboardInsights("month", `${month}-01`),
        ]);

        if (!active) return;

        setReviews(reviewResult.reviews);

        const insightMap: Record<string, DashboardEmployeeInsight> = {};

        insightResult.employee_insights.forEach((item) => {
          insightMap[
            getInsightKey(item.employee_id, item.insight_month)
          ] = item;
        });

        setInsights(insightMap);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load employee insights.",
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, [month]);

  const reviewsByEmployee = useMemo(() => {
    const map = new Map<string, ReviewRecord>();

    reviews.forEach((review) => {
      map.set(review.employee_id, review);
    });

    return map;
  }, [reviews]);

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();

    return employees.filter((employee) => {
      const hasReview = reviewsByEmployee.has(employee.id);

      const hasInsight = Boolean(
        insights[getInsightKey(employee.id, month)],
      );

      const matchesSearch =
        !query ||
        employee.full_name.toLowerCase().includes(query) ||
        employee.email.toLowerCase().includes(query);

      const matchesFilter =
        filter === "all" ||
        (filter === "generated" && hasInsight) ||
        (filter === "not_generated" && hasReview && !hasInsight) ||
        (filter === "no_review" && !hasReview);

      return matchesSearch && matchesFilter;
    });
  }, [employees, reviewsByEmployee, insights, search, filter, month]);

  const paginatedEmployees = filteredEmployees.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  // Generate insight and automatically open the report.

  const handleGenerate = async (employee: Employee) => {
    const review = reviewsByEmployee.get(employee.id);

    if (!review) return;

    try {
      setGeneratingId(employee.id);
      setError("");

      const result = await generateInsight(
        employee.id,
        review.review_month,
      );

      const savedInsight: DashboardEmployeeInsight = {
        employee_id: result.insight.employee_id,
        employee_name: employee.full_name,
        insight_month: result.insight.insight_month,
        status: result.insight.status,
        facts: result.insight.facts,
        insight: result.insight.insight,
        created_at: result.insight.created_at,
      };

      setInsights((previous) => ({
        ...previous,
        [getInsightKey(employee.id, savedInsight.insight_month)]:
          savedInsight,
      }));

      // Automatically open the newly generated AI report.
      setSelectedInsight(savedInsight);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate the employee insight.",
      );
    } finally {
      setGeneratingId("");
    }
  };

  const formatMonth = (value: string) =>
    new Date(`${value.slice(0, 7)}-01T00:00:00`).toLocaleDateString(
      "en-IN",
      {
        month: "long",
        year: "numeric",
      },
    );

  const showingFrom =
    filteredEmployees.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;

  const showingTo = Math.min(page * PAGE_SIZE, filteredEmployees.length);

  return (
    <Box>
      <Card
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2.5,
        }}
      >
        <CardContent sx={{ p: 2 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 1,
              flexWrap: "wrap",
              mb: 1.5,
            }}
          >
            <Box>
              <Typography sx={{ fontSize: 15, fontWeight: 700 }}>
                Individual Performance Insights
              </Typography>

              <Typography
                sx={{ mt: 0.25, fontSize: 11.5, color: "text.secondary" }}
              >
                View or generate AI-powered insights for employee reviews.
              </Typography>
            </Box>

            <TextField
              size="small"
              type="month"
              label="Review Month"
              value={month}
              onChange={(event) => {
                if (event.target.value) setMonth(event.target.value);
              }}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={{ minWidth: 160 }}
              disabled={loading || Boolean(generatingId)}
            />
          </Box>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 1,
              mb: 1.5,
            }}
          >
            <TextField
              size="small"
              placeholder="Search employee..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              sx={{
                flex: 1,
                minWidth: 200,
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

            <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap" }}>
              {(
                [
                  ["all", "All"],
                  ["generated", "Generated"],
                  ["not_generated", "Not Generated"],
                  ["no_review", "No Review"],
                ] as const
              ).map(([value, label]) => (
                <Button
                  key={value}
                  size="small"
                  variant={filter === value ? "contained" : "outlined"}
                  onClick={() => setFilter(value)}
                  sx={{
                    px: 1.25,
                    fontSize: 10.5,
                    textTransform: "none",
                    borderRadius: 1.5,
                  }}
                >
                  {label}
                </Button>
              ))}
            </Box>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 1.5 }}>
              {error}
            </Alert>
          )}

          {loading ? (
            <Box
              sx={{
                minHeight: 220,
                display: "grid",
                placeItems: "center",
              }}
            >
              <CircularProgress size={26} />
            </Box>
          ) : employees.length === 0 ? (
            <Box
              sx={{
                minHeight: 180,
                display: "grid",
                placeItems: "center",
              }}
            >
              <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
                No employees are available.
              </Typography>
            </Box>
          ) : filteredEmployees.length === 0 ? (
            <Box
              sx={{
                minHeight: 180,
                display: "grid",
                placeItems: "center",
                textAlign: "center",
              }}
            >
              <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
                No employees match the selected filters.
              </Typography>
            </Box>
          ) : (
            <>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "minmax(0, 1fr) auto",
                    sm: "minmax(0, 1fr) 130px 130px",
                  },
                  gap: 1,
                  alignItems: "center",
                  px: 1.25,
                  py: 1,
                  bgcolor: "#F7F9FC",
                  borderRadius: 1.5,
                }}
              >
                <Typography
                  sx={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: "text.secondary",
                  }}
                >
                  EMPLOYEE
                </Typography>

                <Typography
                  sx={{
                    display: { xs: "none", sm: "block" },
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: "text.secondary",
                  }}
                >
                  INSIGHT STATUS
                </Typography>

                <Typography
                  sx={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: "text.secondary",
                    textAlign: "center",
                  }}
                >
                  ACTION
                </Typography>
              </Box>

              {paginatedEmployees.map((employee) => {
                const review = reviewsByEmployee.get(employee.id);

                const insight =
                  insights[getInsightKey(employee.id, month)];

                const generating = generatingId === employee.id;

                return (
                  <Box
                    key={employee.id}
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "minmax(0, 1fr) auto",
                        sm: "minmax(0, 1fr) 130px 130px",
                      },
                      gap: 1,
                      alignItems: "center",
                      px: 1.25,
                      py: 1,
                      minHeight: 58,
                      borderBottom: "1px solid",
                      borderColor: "divider",
                      "&:last-child": { borderBottom: 0 },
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
                          fontSize: 12,
                          fontWeight: 700,
                          bgcolor: "#EAF0FF",
                          color: "#356AE6",
                        }}
                      >
                        {employee.full_name.charAt(0).toUpperCase()}
                      </Avatar>

                      <Box sx={{ minWidth: 0 }}>
                        <Typography noWrap sx={{ fontSize: 12, fontWeight: 650 }}>
                          {employee.full_name}
                        </Typography>

                        <Typography
                          noWrap
                          sx={{ fontSize: 10.5, color: "text.secondary" }}
                        >
                          {employee.email}
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ display: { xs: "none", sm: "block" } }}>
                      <Chip
                        size="small"
                        label={
                          insight
                            ? "Generated"
                            : review
                              ? "Not Generated"
                              : "No Review"
                        }
                        color={
                          insight
                            ? "success"
                            : review
                              ? "warning"
                              : "default"
                        }
                        variant="outlined"
                        sx={{ height: 23, fontSize: 10 }}
                      />
                    </Box>

                    <Box sx={{ display: "flex", justifyContent: "center" }}>
                      {insight ? (
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={
                            <VisibilityOutlinedIcon sx={{ fontSize: 16 }} />
                          }
                          onClick={() => setSelectedInsight(insight)}
                          sx={{ textTransform: "none", fontSize: 10.5 }}
                        >
                          View
                        </Button>
                      ) : review ? (
                        <Button
                          size="small"
                          variant="contained"
                          disabled={Boolean(generatingId)}
                          startIcon={
                            generating ? (
                              <CircularProgress size={13} color="inherit" />
                            ) : (
                              <AutoAwesomeOutlinedIcon sx={{ fontSize: 16 }} />
                            )
                          }
                          onClick={() => handleGenerate(employee)}
                          sx={{ textTransform: "none", fontSize: 10.5 }}
                        >
                          {generating ? "Generating" : "Generate"}
                        </Button>
                      ) : (
                        <Typography
                          sx={{ fontSize: 10.5, color: "text.secondary" }}
                        >
                          Unavailable
                        </Typography>
                      )}
                    </Box>
                  </Box>
                );
              })}

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 1,
                  mt: 1,
                  pt: 1.25,
                  minHeight: 48,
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
        </CardContent>
      </Card>

      {/* AI Report Dialog */}

      <Dialog
        open={Boolean(selectedInsight)}
        onClose={() => setSelectedInsight(null)}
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
          AI Performance Report

          <IconButton
            size="small"
            onClick={() => setSelectedInsight(null)}
          >
            <CloseOutlinedIcon sx={{ fontSize: 19 }} />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 2 }}>
          {selectedInsight && (
            <Box>
              <Box sx={{ mb: 2 }}>
                <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
                  {selectedInsight.employee_name}
                </Typography>

                <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
                  {formatMonth(selectedInsight.insight_month)}
                </Typography>
              </Box>

              <Chip
                size="small"
                label={selectedInsight.status.replaceAll("_", " ")}
                color={
                  selectedInsight.status === "top_performer"
                    ? "success"
                    : selectedInsight.status === "needs_attention"
                      ? "warning"
                      : "info"
                }
                sx={{ mb: 1.5, textTransform: "capitalize" }}
              />

              <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
                {selectedInsight.insight.headline}
              </Typography>

              <Typography
                sx={{
                  mt: 1,
                  fontSize: 12.5,
                  lineHeight: 1.7,
                  color: "text.secondary",
                }}
              >
                {selectedInsight.insight.summary}
              </Typography>

              <Typography sx={{ mt: 2.5, fontSize: 13, fontWeight: 700 }}>
                Strengths
              </Typography>

              {selectedInsight.insight.strengths.map((item, index) => (
                <Typography key={index} sx={{ mt: 0.75, fontSize: 12 }}>
                  • {item}
                </Typography>
              ))}

              <Typography sx={{ mt: 2.5, fontSize: 13, fontWeight: 700 }}>
                Areas to Work On
              </Typography>

              {selectedInsight.insight.areas_to_work_on.map((item, index) => (
                <Box key={index} sx={{ mt: 1.25 }}>
                  <Typography sx={{ fontSize: 12, fontWeight: 650 }}>
                    {item.area}
                  </Typography>

                  <Typography
                    sx={{
                      mt: 0.25,
                      fontSize: 12,
                      color: "text.secondary",
                    }}
                  >
                    {item.detail}
                  </Typography>

                  <Typography sx={{ mt: 0.25, fontSize: 12 }}>
                    Suggested action: {item.suggested_action}
                  </Typography>
                </Box>
              ))}

              <Typography sx={{ mt: 2.5, fontSize: 13, fontWeight: 700 }}>
                Manager Talking Points
              </Typography>

              {selectedInsight.insight.talking_points.map((item, index) => (
                <Typography key={index} sx={{ mt: 0.75, fontSize: 12 }}>
                  • {item}
                </Typography>
              ))}
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default AIInsights;
