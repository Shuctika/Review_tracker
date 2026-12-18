import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Typography,
} from "@mui/material";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";

import ReviewFilters from "../../components/ReviewFilters";
import type { EmployeeReview, EmployeeSafeInsight } from "./employeeService";

const COLORS = {
  blue: "#356AE6",
  teal: "#0F9D91",
  purple: "#8264C8",
  border: "#E6EAF0",
  muted: "#718096",
  text: "#243247",
  completed: "#18866F",
  pending: "#D99A32",
};

const cardSx = {
  height: "100%",
  border: `1px solid ${COLORS.border}`,
  borderRadius: 2.5,
  boxShadow: "0 2px 8px rgba(25, 42, 70, 0.035)",
  backgroundColor: "#FFFFFF",
};

const sectionTitleSx = {
  fontSize: 14,
  fontWeight: 700,
  color: COLORS.text,
};

const subtitleSx = {
  fontSize: 11,
  color: COLORS.muted,
};

const formatMonth = (value: string) =>
  new Date(`${value.slice(0, 7)}-01T00:00:00`).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

const getStatusConfig = (status: EmployeeSafeInsight["status"]) => {
  switch (status) {
    case "top_performer":
      return {
        label: "Strong Performance",
        bg: "#E8F6F1",
        color: COLORS.completed,
      };
    case "needs_attention":
      return {
        label: "Growth Focus",
        bg: "#FBF4E8",
        color: "#A87519",
      };
    default:
      return {
        label: "On Track",
        bg: "#EEF3FF",
        color: COLORS.blue,
      };
  }
};

const getTrendLabel = (trend: EmployeeSafeInsight["facts"]["trend"]) => {
  switch (trend) {
    case "improving":
      return "Improving";
    case "declining":
      return "Needs focus";
    case "first_review":
      return "First review";
    default:
      return "Steady";
  }
};

interface EmployeeAIInsightsProps {
  reviews: EmployeeReview[];
  insights: EmployeeSafeInsight[];
  loading: boolean;
  error: string;
  generatingMonth: string;
  onGenerateInsight: (reviewMonth: string) => void;
  availableYears: string[];
  selectedYear: string;
  selectedMonth: string;
  onYearChange: (year: string) => void;
  onMonthChange: (month: string) => void;
}

const EmployeeAIInsights = ({
  reviews,
  insights,
  loading,
  error,
  generatingMonth,
  onGenerateInsight,
  availableYears,
  selectedYear,
  selectedMonth,
  onYearChange,
  onMonthChange,
}: EmployeeAIInsightsProps) => {
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>("");

  const filteredReviews = useMemo(
    () =>
      reviews.filter((review) => {
        const [year, month] = review.review_month.split("-");
        const matchesYear = selectedYear === "all" || year === selectedYear;
        const matchesMonth =
          selectedMonth === "all" || month === selectedMonth;
        return matchesYear && matchesMonth;
      }),
    [reviews, selectedYear, selectedMonth],
  );

  const filteredInsights = useMemo(
    () =>
      insights.filter((item) => {
        const [year, month] = item.insight_month.split("-");
        const matchesYear = selectedYear === "all" || year === selectedYear;
        const matchesMonth =
          selectedMonth === "all" || month === selectedMonth;
        return matchesYear && matchesMonth;
      }),
    [insights, selectedYear, selectedMonth],
  );

  // Keep active selection aligned with the filtered list.
  const activeInsight =
    filteredInsights.find((item) => item.insight_month === selectedMonthKey) ??
    filteredInsights[0] ??
    null;

  const reviewsWithoutInsight = useMemo(() => {
    const insightMonths = new Set(
      filteredInsights.map((item) => item.insight_month.slice(0, 7)),
    );
    return filteredReviews
      .filter((review) => !insightMonths.has(review.review_month.slice(0, 7)))
      .sort((a, b) => b.review_month.localeCompare(a.review_month));
  }, [filteredReviews, filteredInsights]);

  const latestUninsightReview = reviewsWithoutInsight[0] ?? null;

  const statusConfig = activeInsight
    ? getStatusConfig(activeInsight.status)
    : null;

  return (
    <Box>
      <ReviewFilters
        years={availableYears}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        onYearChange={onYearChange}
        onMonthChange={onMonthChange}
        allowAllYears={false}
      />

      {error && (
        <Alert severity="warning" sx={{ mb: 2, fontSize: 12.5 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Card elevation={0} sx={cardSx}>
          <CardContent
            sx={{
              py: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 1.5,
            }}
          >
            <CircularProgress size={22} />
            <Typography variant="body2" color="text.secondary">
              Loading your AI insights...
            </Typography>
          </CardContent>
        </Card>
      ) : filteredReviews.length === 0 ? (
        <Card elevation={0} sx={cardSx}>
          <CardContent sx={{ p: 3 }}>
            <Box
              sx={{
                p: 2.5,
                borderRadius: 2,
                backgroundColor: "#FFFBF2",
                border: "1px solid #F1DFB6",
              }}
            >
              <Typography
                sx={{ fontSize: 13.5, fontWeight: 700, color: "#8A6116" }}
              >
                No review available for this period yet
              </Typography>
              <Typography
                sx={{ mt: 0.5, fontSize: 12.5, color: "#8A6116" }}
              >
                Your AI performance insights can be generated once your review
                for this period is completed.
              </Typography>
            </Box>
          </CardContent>
        </Card>
      ) : !activeInsight ? (
        <Card elevation={0} sx={cardSx}>
          <CardContent sx={{ p: 2.5 }}>
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                backgroundColor: "#F8F7FC",
                border: "1px solid #E4DFF3",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 1.5,
              }}
            >
              <Box sx={{ minWidth: 220, flex: 1 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    mb: 0.6,
                  }}
                >
                  <Chip
                    icon={<AutoAwesomeOutlinedIcon />}
                    label="AI"
                    size="small"
                    sx={{
                      height: 22,
                      backgroundColor: "#F1ECFC",
                      color: COLORS.purple,
                      fontWeight: 650,
                      fontSize: 11,
                      "& .MuiChip-icon": { color: COLORS.purple, fontSize: 13 },
                    }}
                  />
                  <Typography
                    sx={{ fontSize: 13.5, fontWeight: 700, color: COLORS.text }}
                  >
                    Generate your AI insight for{" "}
                    {latestUninsightReview
                      ? formatMonth(latestUninsightReview.review_month)
                      : "this period"}
                  </Typography>
                </Box>
                <Typography sx={{ fontSize: 12, color: COLORS.muted }}>
                  Your review is complete. Generate your personal AI summary,
                  strengths, and next steps directly for this month.
                </Typography>
              </Box>

              {latestUninsightReview && (
                <Button
                  size="small"
                  variant="contained"
                  disabled={Boolean(generatingMonth)}
                  startIcon={
                    generatingMonth === latestUninsightReview.review_month ? (
                      <CircularProgress size={14} color="inherit" />
                    ) : (
                      <AutoAwesomeOutlinedIcon sx={{ fontSize: 16 }} />
                    )
                  }
                  onClick={() =>
                    onGenerateInsight(latestUninsightReview.review_month)
                  }
                  sx={{
                    textTransform: "none",
                    fontSize: 12,
                    backgroundColor: COLORS.purple,
                    "&:hover": { backgroundColor: "#6E51B3" },
                  }}
                >
                  {generatingMonth === latestUninsightReview.review_month
                    ? "Generating..."
                    : "Generate AI Insight"}
                </Button>
              )}
            </Box>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {/* Main insight card */}
          <Grid
            size={{
              xs: 12,
              lg:
                filteredInsights.length > 1 || reviewsWithoutInsight.length > 0
                  ? 8
                  : 12,
            }}
          >
            <Card elevation={0} sx={cardSx}>
              <CardContent sx={{ p: { xs: 1.75, md: 2 } }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 1,
                    mb: 2,
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 1,
                    }}
                  >
                    <Typography
                      sx={{ fontSize: 15, fontWeight: 700, color: COLORS.text }}
                    >
                      {formatMonth(activeInsight.insight_month)}
                    </Typography>

                    <Chip
                      icon={<AutoAwesomeOutlinedIcon />}
                      label="AI"
                      size="small"
                      sx={{
                        height: 22,
                        backgroundColor: "#F1ECFC",
                        color: COLORS.purple,
                        fontWeight: 650,
                        fontSize: 11,
                        "& .MuiChip-icon": {
                          color: COLORS.purple,
                          fontSize: 13,
                        },
                      }}
                    />
                  </Box>

                  {statusConfig && (
                    <Chip
                      label={statusConfig.label}
                      size="small"
                      sx={{
                        height: 22,
                        fontSize: 11,
                        backgroundColor: statusConfig.bg,
                        color: statusConfig.color,
                        fontWeight: 700,
                        borderRadius: 1.5,
                      }}
                    />
                  )}
                </Box>

                {/* Summary panel matching manager AI highlights */}
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    backgroundColor: "#F8F7FC",
                    border: "1px solid #E4DFF3",
                  }}
                >
                  {activeInsight.headline && (
                    <Typography
                      sx={{
                        fontSize: 13.5,
                        fontWeight: 700,
                        color: COLORS.text,
                        mb: 0.5,
                      }}
                    >
                      {activeInsight.headline}
                    </Typography>
                  )}

                  <Typography
                    sx={{
                      fontSize: 12.5,
                      lineHeight: 1.7,
                      color: COLORS.text,
                    }}
                  >
                    {activeInsight.employee_summary ||
                      "No summary message is available for this month yet."}
                  </Typography>
                </Box>

                {/* Key performance snapshot */}
                <Grid container spacing={1.5} sx={{ mt: 2 }}>
                  {[
                    {
                      label: "Monthly Score",
                      value: `${activeInsight.facts.latest_avg.toFixed(1)} / 5`,
                    },
                    {
                      label: "Change vs Previous",
                      value:
                        activeInsight.facts.change === null
                          ? "First review"
                          : `${activeInsight.facts.change > 0 ? "+" : ""}${activeInsight.facts.change.toFixed(1)}`,
                    },
                    {
                      label: "Trend",
                      value: getTrendLabel(activeInsight.facts.trend),
                    },
                    {
                      label: "Strongest Area",
                      value: `${activeInsight.facts.strongest_dimension.name} (${activeInsight.facts.strongest_dimension.score}/5)`,
                    },
                  ].map((item) => (
                    <Grid key={item.label} size={{ xs: 6, md: 3 }}>
                      <Box
                        sx={{
                          p: 1.25,
                          borderRadius: 2,
                          backgroundColor: "#F6F8FB",
                          border: `1px solid ${COLORS.border}`,
                          height: "100%",
                        }}
                      >
                        <Typography sx={subtitleSx}>{item.label}</Typography>
                        <Typography
                          sx={{
                            mt: 0.25,
                            fontSize: 12.5,
                            fontWeight: 700,
                            color: COLORS.text,
                          }}
                        >
                          {item.value}
                        </Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>

                {/* Strengths & Areas to work on */}
                <Grid container spacing={1.75} sx={{ mt: 2 }}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Box
                      sx={{
                        height: "100%",
                        p: 1.5,
                        border: `1px solid ${COLORS.border}`,
                        borderRadius: 2,
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 0.75,
                          mb: 0.75,
                        }}
                      >
                        <Typography
                          sx={{ color: COLORS.completed, fontSize: 14 }}
                        >
                          ↑
                        </Typography>
                        <Typography sx={sectionTitleSx}>Strengths</Typography>
                      </Box>

                      <Divider sx={{ mb: 0.75 }} />

                      {activeInsight.strengths.length === 0 ? (
                        <Typography sx={{ py: 1, ...subtitleSx }}>
                          No strengths listed for this period.
                        </Typography>
                      ) : (
                        activeInsight.strengths.map((item, index) => (
                          <Box
                            key={index}
                            sx={{
                              display: "flex",
                              alignItems: "flex-start",
                              gap: 0.75,
                              py: 0.65,
                              borderBottom:
                                index < activeInsight.strengths.length - 1
                                  ? `1px solid ${COLORS.border}`
                                  : "none",
                            }}
                          >
                            <Typography
                              sx={{
                                color: COLORS.completed,
                                fontSize: 12,
                                lineHeight: 1.6,
                              }}
                            >
                              •
                            </Typography>
                            <Typography
                              sx={{
                                fontSize: 12,
                                lineHeight: 1.6,
                                color: COLORS.text,
                              }}
                            >
                              {item}
                            </Typography>
                          </Box>
                        ))
                      )}
                    </Box>
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                    <Box
                      sx={{
                        height: "100%",
                        p: 1.5,
                        border: `1px solid ${COLORS.border}`,
                        borderRadius: 2,
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 0.75,
                          mb: 0.75,
                        }}
                      >
                        <Typography
                          sx={{ color: COLORS.pending, fontSize: 14 }}
                        >
                          !
                        </Typography>
                        <Typography sx={sectionTitleSx}>
                          Areas to work on
                        </Typography>
                      </Box>

                      <Divider sx={{ mb: 0.75 }} />

                      {activeInsight.areas_to_work_on.length === 0 ? (
                        <Typography sx={{ py: 1, ...subtitleSx }}>
                          No focus areas listed for this period.
                        </Typography>
                      ) : (
                        activeInsight.areas_to_work_on.map((item, index) => (
                          <Box
                            key={index}
                            sx={{
                              py: 0.75,
                              borderBottom:
                                index <
                                activeInsight.areas_to_work_on.length - 1
                                  ? `1px solid ${COLORS.border}`
                                  : "none",
                            }}
                          >
                            <Typography
                              sx={{
                                fontSize: 12,
                                fontWeight: 700,
                                color: COLORS.text,
                              }}
                            >
                              {item.area}
                            </Typography>

                            {item.detail && (
                              <Typography
                                sx={{
                                  mt: 0.25,
                                  fontSize: 11.5,
                                  lineHeight: 1.6,
                                  color: COLORS.muted,
                                }}
                              >
                                {item.detail}
                              </Typography>
                            )}

                            {item.suggested_action && (
                              <Box
                                sx={{
                                  mt: 0.6,
                                  px: 1,
                                  py: 0.6,
                                  borderRadius: 1.5,
                                  backgroundColor: "#F6F8FB",
                                  border: `1px solid ${COLORS.border}`,
                                }}
                              >
                                <Typography
                                  sx={{
                                    fontSize: 11.5,
                                    lineHeight: 1.5,
                                    color: COLORS.text,
                                  }}
                                >
                                  <strong>Next step:</strong>{" "}
                                  {item.suggested_action}
                                </Typography>
                              </Box>
                            )}
                          </Box>
                        ))
                      )}
                    </Box>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Monthly history & generate sidebar */}
          {(filteredInsights.length > 1 ||
            reviewsWithoutInsight.length > 0) && (
            <Grid size={{ xs: 12, lg: 4 }}>
              <Card elevation={0} sx={cardSx}>
                <CardContent sx={{ p: 1.75 }}>
                  <Typography sx={sectionTitleSx}>Monthly insights</Typography>
                  <Typography sx={{ ...subtitleSx, mt: 0.25, mb: 1.25 }}>
                    View or generate your insight for each month
                  </Typography>

                  <Divider sx={{ mb: 0.75 }} />

                  {filteredInsights.map((item) => {
                    const selected =
                      item.insight_month === activeInsight.insight_month;
                    const itemStatus = getStatusConfig(item.status);

                    return (
                      <Box
                        key={item.insight_month}
                        onClick={() => setSelectedMonthKey(item.insight_month)}
                        sx={{
                          p: 1.15,
                          mb: 0.6,
                          borderRadius: 2,
                          cursor: "pointer",
                          border: `1px solid ${selected ? "#C9BDF2" : COLORS.border}`,
                          backgroundColor: selected ? "#F8F7FC" : "#FFFFFF",
                          transition: "background-color 0.15s ease",
                          "&:hover": {
                            backgroundColor: selected ? "#F8F7FC" : "#F8FAFD",
                          },
                        }}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 1,
                          }}
                        >
                          <Typography
                            sx={{
                              fontSize: 12.5,
                              fontWeight: selected ? 700 : 600,
                              color: COLORS.text,
                            }}
                          >
                            {formatMonth(item.insight_month)}
                          </Typography>

                          <Chip
                            label={`${item.facts.latest_avg.toFixed(1)}`}
                            size="small"
                            sx={{
                              height: 20,
                              minWidth: 38,
                              backgroundColor: itemStatus.bg,
                              color: itemStatus.color,
                              fontWeight: 700,
                              borderRadius: 1.5,
                              fontSize: 11,
                            }}
                          />
                        </Box>

                        {item.headline && (
                          <Typography
                            noWrap
                            sx={{ mt: 0.3, fontSize: 11, color: COLORS.muted }}
                          >
                            {item.headline}
                          </Typography>
                        )}
                      </Box>
                    );
                  })}

                  {reviewsWithoutInsight.map((review) => {
                    const generating = generatingMonth === review.review_month;

                    return (
                      <Box
                        key={review.review_month}
                        sx={{
                          p: 1.15,
                          mb: 0.6,
                          borderRadius: 2,
                          border: `1px dashed ${COLORS.border}`,
                          backgroundColor: "#FAFBFD",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 1,
                        }}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            sx={{
                              fontSize: 12.5,
                              fontWeight: 600,
                              color: COLORS.text,
                            }}
                          >
                            {formatMonth(review.review_month)}
                          </Typography>
                          <Typography
                            sx={{ fontSize: 11, color: COLORS.muted }}
                          >
                            Not generated yet
                          </Typography>
                        </Box>

                        <Button
                          size="small"
                          variant="outlined"
                          disabled={Boolean(generatingMonth)}
                          startIcon={
                            generating ? (
                              <CircularProgress size={12} color="inherit" />
                            ) : (
                              <AutoAwesomeOutlinedIcon sx={{ fontSize: 14 }} />
                            )
                          }
                          onClick={() =>
                            onGenerateInsight(review.review_month)
                          }
                          sx={{
                            textTransform: "none",
                            fontSize: 11,
                            py: 0.25,
                            whiteSpace: "nowrap",
                            borderColor: "#D8CFF2",
                            color: COLORS.purple,
                            "&:hover": {
                              borderColor: COLORS.purple,
                              backgroundColor: "#F1ECFC",
                            },
                          }}
                        >
                          {generating ? "Generating..." : "Generate"}
                        </Button>
                      </Box>
                    );
                  })}
                </CardContent>
              </Card>
            </Grid>
          )}
        </Grid>
      )}
    </Box>
  );
};

export default EmployeeAIInsights;
