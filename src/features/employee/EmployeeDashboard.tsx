
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  AppBar,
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
  Divider,
  Drawer,
  Grid,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
} from "@mui/material";

import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import HistoryIcon from "@mui/icons-material/History";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { getSession} from "../auth/session";
import {
  generateEmployeeInsight,
  getEmployeeInsights,
  getEmployeeReviews,
  type EmployeeReview,
  type EmployeeSafeInsight,
} from "./employeeService";
import EmployeeAIInsights from "./EmployeeAIInsights";
import ReviewFilters from "../../components/ReviewFilters";
import { logout } from "../auth/authUtils";

const DRAWER_WIDTH = 230;

type Section = "dashboard" | "reviews" | "insights";

const COLORS = {
  navy: "#172B4D",
  blue: "#356AE6",
  teal: "#0F9D91",
  purple: "#8264C8",
  amber: "#D99A32",
  completed: "#18866F",
  background: "#F5F7FA",
  border: "#E6EAF0",
  muted: "#718096",
  text: "#243247",
};

const menuItems = [
  {
    label: "Dashboard",
    value: "dashboard" as Section,
    icon: <DashboardOutlinedIcon />,
  },
  {
    label: "My Reviews",
    value: "reviews" as Section,
    icon: <HistoryIcon />,
  },
  {
    label: "AI Insights",
    value: "insights" as Section,
    icon: <InsightsOutlinedIcon />,
  },
];

const formatMonth = (month: string) =>
  new Date(`${month}T00:00:00`).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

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

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const user = getSession();

  const [selectedYear, setSelectedYear] = useState(
    String(new Date().getFullYear()),
  );
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [activeSection, setActiveSection] = useState<Section>("dashboard");

  const [reviews, setReviews] = useState<EmployeeReview[]>([]);
  const [insights, setInsights] = useState<EmployeeSafeInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [generatingMonth, setGeneratingMonth] = useState("");
  const [error, setError] = useState("");
  const [insightsError, setInsightsError] = useState("");
  const [selectedInsight, setSelectedInsight] =
    useState<EmployeeSafeInsight | null>(null);

  const availableYears = useMemo(() => {
    const currentYear = String(new Date().getFullYear());
    return Array.from(
      new Set([
        currentYear,
        ...reviews.map((review) => review.review_month.slice(0, 4)),
      ]),
    ).sort((a, b) => b.localeCompare(a));
  }, [reviews]);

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

  const insightsByMonth = useMemo(() => {
    const map = new Map<string, EmployeeSafeInsight>();
    insights.forEach((item) => {
      map.set(item.insight_month.slice(0, 7), item);
    });
    return map;
  }, [insights]);

  const latestInsight = filteredInsights[0] ?? null;

  useEffect(() => {
    if (!user) {
      navigate("/", { replace: true });
      return;
    }

    let active = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");
        setInsightsLoading(true);
        setInsightsError("");

        const currentYear = String(new Date().getFullYear());

        // Fetch reviews and insights concurrently so there is no waterfall.
        const [reviewsResult, insightsResult] = await Promise.allSettled([
          getEmployeeReviews(user.id),
          getEmployeeInsights(user.id, [currentYear]),
        ]);

        if (!active) return;

        if (reviewsResult.status === "fulfilled") {
          setReviews(reviewsResult.value);

          // If reviews include any year outside currentYear, fetch those too.
          const extraYears = Array.from(
            new Set(
              reviewsResult.value
                .map((review) => review.review_month.slice(0, 4))
                .filter((year) => year !== currentYear),
            ),
          );

          if (extraYears.length > 0 && insightsResult.status === "fulfilled") {
            try {
              const extraInsights = await getEmployeeInsights(
                user.id,
                extraYears,
              );
              if (active) {
                const merged = new Map<string, EmployeeSafeInsight>();
                [...insightsResult.value, ...extraInsights].forEach((item) => {
                  merged.set(item.insight_month, item);
                });
                setInsights(
                  Array.from(merged.values()).sort((a, b) =>
                    b.insight_month.localeCompare(a.insight_month),
                  ),
                );
              }
            } catch {
              if (active) setInsights(insightsResult.value);
            }
          } else if (insightsResult.status === "fulfilled") {
            setInsights(insightsResult.value);
          }
        } else {
          setError(
            reviewsResult.reason instanceof Error
              ? reviewsResult.reason.message
              : "Unable to load performance reviews.",
          );
          if (insightsResult.status === "fulfilled") {
            setInsights(insightsResult.value);
          }
        }

        if (insightsResult.status === "rejected") {
          setInsightsError(
            insightsResult.reason instanceof Error
              ? insightsResult.reason.message
              : "Unable to load AI insights.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
          setInsightsLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      active = false;
    };
  }, [user?.id, navigate]);

  const latestReview = filteredReviews[0];

  const overallPercentage = useMemo(() => {
    if (!filteredReviews.length) return 0;

    const totalScore = filteredReviews.reduce(
      (total, review) =>
        total +
        review.output_quality +
        review.attendance +
        review.teamwork,
      0,
    );

    return Math.round(
      (totalScore / (filteredReviews.length * 15)) * 100,
    );
  }, [filteredReviews]);

  const latestPercentage = latestReview
    ? Math.round(
        ((latestReview.output_quality +
          latestReview.attendance +
          latestReview.teamwork) /
          15) *
          100,
      )
    : 0;

  const performanceCategory = !latestReview
    ? "No review yet"
    : latestPercentage < 60
      ? "Needs improvement"
      : latestPercentage < 80
        ? "Good performance"
        : "Excellent performance";

  const performanceColor =
    latestPercentage < 60
      ? "#C94B4B"
      : latestPercentage < 80
        ? COLORS.amber
        : "#18866F";

  const monthlyPerformance = useMemo(() => {
    const monthlyGroups = new Map<
      string,
      {
        outputQuality: number;
        attendance: number;
        teamwork: number;
        count: number;
      }
    >();

    filteredReviews.forEach((review) => {
      const current = monthlyGroups.get(review.review_month) ?? {
        outputQuality: 0,
        attendance: 0,
        teamwork: 0,
        count: 0,
      };

      current.outputQuality += review.output_quality;
      current.attendance += review.attendance;
      current.teamwork += review.teamwork;
      current.count += 1;

      monthlyGroups.set(review.review_month, current);
    });

    return Array.from(monthlyGroups.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, scores]) => ({
        month: new Date(`${month}T00:00:00`).toLocaleDateString("en-IN", {
          month: "short",
          year: "2-digit",
        }),
        "Output Quality": Number(
          (scores.outputQuality / scores.count).toFixed(1),
        ),
        Attendance: Number((scores.attendance / scores.count).toFixed(1)),
        Teamwork: Number((scores.teamwork / scores.count).toFixed(1)),
      }));
  }, [filteredReviews]);

  const handleLogout = () => logout();

  const handleGenerateInsight = async (
    reviewMonth: string,
    openDialog = false,
  ) => {
    if (!user) return;

    try {
      setGeneratingMonth(reviewMonth);
      setInsightsError("");

      const created = await generateEmployeeInsight(user.id, reviewMonth);

      setInsights((previous) => {
        const next = [
          created,
          ...previous.filter(
            (item) =>
              item.insight_month.slice(0, 7) !==
              created.insight_month.slice(0, 7),
          ),
        ];
        return next.sort((a, b) =>
          b.insight_month.localeCompare(a.insight_month),
        );
      });

      if (openDialog) {
        setSelectedInsight(created);
      }
    } catch (err) {
      console.error("Employee AI insight error:", err);
      setInsightsError(
        err instanceof Error
          ? err.message
          : "Unable to generate AI insight for this month.",
      );
    } finally {
      setGeneratingMonth("");
    }
  };

  const pageDescription = {
    dashboard: "A summary of your performance and recent evaluations.",
    reviews: "Your monthly evaluation history and manager feedback.",
    insights: "Performance observations and opportunities for growth.",
  };

  const renderDashboard = () => (
    <Box>
      <ReviewFilters
        years={availableYears}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        onYearChange={setSelectedYear}
        onMonthChange={setSelectedMonth}
        allowAllYears={false}
      />

      <Grid container spacing={1.75} sx={{ mt: 0.25 }}>
        {[
          {
            label: "Total Reviews",
            value: filteredReviews.length,
            description: "Evaluations received",
            icon: <AssessmentOutlinedIcon />,
            color: COLORS.blue,
            background: "#EEF3FF",
          },
          {
            label: "Latest Review",
            value: latestReview ? formatMonth(latestReview.review_month) : "—",
            description: "Most recent evaluation",
            icon: <CalendarMonthOutlinedIcon />,
            color: COLORS.teal,
            background: "#E9F7F5",
          },
          {
            label: "Overall Score",
            value: filteredReviews.length ? `${overallPercentage}%` : "—",
            description: "Across selected reviews",
            icon: <TrendingUpOutlinedIcon />,
            color: "#A87520",
            background: "#FBF4E8",
          },
        ].map((stat) => (
          <Grid key={stat.label} size={{ xs: 12, sm: 6, lg: 4 }}>
            <Card elevation={0} sx={cardSx}>
              <CardContent sx={{ p: 1.75, "&:last-child": { pb: 1.75 } }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1.5,
                  }}
                >
                  <Box>
                    <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
                      {stat.label}
                    </Typography>
                    <Typography
                      sx={{
                        mt: 0.5,
                        fontSize: 21,
                        lineHeight: 1.25,
                        fontWeight: 700,
                        color: COLORS.text,
                      }}
                    >
                      {stat.value}
                    </Typography>
                    <Typography
                      sx={{
                        display: "block",
                        mt: 0.25,
                        fontSize: 11,
                        color: "text.secondary",
                      }}
                    >
                      {stat.description}
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      width: 38,
                      height: 38,
                      borderRadius: 2,
                      display: "grid",
                      placeItems: "center",
                      color: stat.color,
                      backgroundColor: stat.background,
                      flexShrink: 0,
                      "& svg": { fontSize: 20 },
                    }}
                  >
                    {stat.icon}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={1.75} sx={{ mt: 2 }}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card elevation={0} sx={cardSx}>
            <CardContent sx={{ p: 2 }}>
              <Typography sx={sectionTitleSx}>
                Latest month performance
              </Typography>
              <Typography sx={{ fontSize: 11.5, color: "text.secondary", mt: 0.25 }}>
                Based on your most recent review in this period.
              </Typography>

              {latestReview ? (
                <Box sx={{ mt: 2, textAlign: "center" }}>
                  <Box
                    component="svg"
                    viewBox="0 0 200 115"
                    sx={{ width: "100%", maxWidth: 200 }}
                  >
                    <path
                      d="M 20 100 A 80 80 0 0 1 180 100"
                      fill="none"
                      stroke="#E9EDF3"
                      strokeWidth="16"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 20 100 A 80 80 0 0 1 180 100"
                      fill="none"
                      stroke={performanceColor}
                      strokeWidth="16"
                      strokeLinecap="round"
                      pathLength="100"
                      strokeDasharray={`${latestPercentage} 100`}
                    />
                  </Box>

                  <Typography
                    sx={{
                      fontSize: "1.55rem",
                      fontWeight: 750,
                      lineHeight: 1.2,
                      color: performanceColor,
                      mt: -1.5,
                    }}
                  >
                    {latestPercentage}%
                  </Typography>
                  <Typography
                    sx={{ fontSize: 13, fontWeight: 650, color: COLORS.text, mt: 0.5 }}
                  >
                    {performanceCategory}
                  </Typography>
                  <Typography sx={{ fontSize: 11.5, color: "text.secondary", mt: 0.25 }}>
                    {formatMonth(latestReview.review_month)}
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ py: 5, textAlign: "center" }}>
                  <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
                    No performance data available for this period.
                  </Typography>
                </Box>
              )}

              <Divider sx={{ my: 1.75 }} />
              <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
                Performance bands: Below 60% — Needs improvement · 60–79% —
                Good · 80% and above — Excellent.
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 7 }}>
          <Card elevation={0} sx={cardSx}>
            <CardContent sx={{ p: 2 }}>
              <Typography sx={sectionTitleSx}>Monthly performance</Typography>
              <Typography sx={{ fontSize: 11.5, color: "text.secondary", mt: 0.25 }}>
                Average ratings across your three review criteria.
              </Typography>

              {monthlyPerformance.length > 0 ? (
                <Box sx={{ width: "100%", height: 225, mt: 1.75 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={monthlyPerformance}
                      margin={{ top: 8, right: 8, left: -22, bottom: 4 }}
                    >
                      <CartesianGrid
                        stroke="#E9EDF3"
                        strokeDasharray="3 3"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 10, fill: COLORS.muted }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[0, 5]}
                        ticks={[0, 1, 2, 3, 4, 5]}
                        tick={{ fontSize: 10, fill: COLORS.muted }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 10,
                          border: `1px solid ${COLORS.border}`,
                          boxShadow: "0 4px 16px rgba(25,42,70,0.08)",
                          fontSize: 12,
                        }}
                      />
                      <Bar
                        dataKey="Output Quality"
                        fill={COLORS.blue}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={24}
                      />
                      <Bar
                        dataKey="Attendance"
                        fill={COLORS.teal}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={24}
                      />
                      <Bar
                        dataKey="Teamwork"
                        fill={COLORS.amber}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={24}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              ) : (
                <Box sx={{ py: 8, textAlign: "center" }}>
                  <Typography variant="body2" color="text.secondary">
                    Monthly performance data will appear after your first review.
                  </Typography>
                </Box>
              )}

              <StackLegend />
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {renderAIHighlights()}
    </Box>
  );

  const renderAIHighlights = () => (
    <Card elevation={0} sx={{ ...cardSx, mt: 2 }}>
      <CardContent sx={{ p: { xs: 1.75, md: 2 } }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 1,
            mb: 1.25,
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
              AI highlights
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
                "& .MuiChip-icon": { color: COLORS.purple, fontSize: 13 },
              }}
            />

            {latestInsight && (
              <Typography sx={{ fontSize: 12, color: COLORS.muted }}>
                {formatMonth(latestInsight.insight_month)}
              </Typography>
            )}
          </Box>

          <Button
            size="small"
            onClick={() => setActiveSection("insights")}
            sx={{
              textTransform: "none",
              fontSize: 12,
              color: COLORS.blue,
            }}
          >
            View full insights
          </Button>
        </Box>

        {insightsError && (
          <Alert
            severity="warning"
            onClose={() => setInsightsError("")}
            sx={{ mb: 1.5, fontSize: 12 }}
          >
            {insightsError}
          </Alert>
        )}

        {insightsLoading ? (
          <Box
            sx={{
              minHeight: 110,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 1.5,
            }}
          >
            <CircularProgress size={20} />
            <Typography variant="body2" color="text.secondary">
              Loading AI highlights...
            </Typography>
          </Box>
        ) : !latestInsight ? (
          <Box
            sx={{
              p: 2,
              borderRadius: 2,
              backgroundColor:
                filteredReviews.length === 0 ? "#FFFBF2" : "#F8F7FC",
              border: `1px solid ${filteredReviews.length === 0 ? "#F1DFB6" : "#E4DFF3"}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 1.5,
            }}
          >
            <Typography
              sx={{
                fontSize: 12.5,
                flex: 1,
                minWidth: 200,
                color: filteredReviews.length === 0 ? "#8A6116" : COLORS.muted,
              }}
            >
              {filteredReviews.length === 0
                ? "No performance review is available for this period yet. AI highlights can be generated once your review is completed."
                : "Your AI insight for this period has not been generated yet. Generate it now to view your summary and focus areas."}
            </Typography>

            {filteredReviews.length > 0 && (() => {
              const targetMonth =
                [...filteredReviews]
                  .sort((a, b) => b.review_month.localeCompare(a.review_month))[0]
                  .review_month;
              const isGenerating = generatingMonth === targetMonth;

              return (
                <Button
                  size="small"
                  variant="contained"
                  disabled={Boolean(generatingMonth)}
                  startIcon={
                    isGenerating ? (
                      <CircularProgress size={13} color="inherit" />
                    ) : (
                      <AutoAwesomeOutlinedIcon sx={{ fontSize: 15 }} />
                    )
                  }
                  onClick={() => handleGenerateInsight(targetMonth)}
                  sx={{
                    textTransform: "none",
                    fontSize: 11.5,
                    whiteSpace: "nowrap",
                    backgroundColor: COLORS.purple,
                    "&:hover": { backgroundColor: "#6E51B3" },
                  }}
                >
                  {isGenerating ? "Generating..." : "Generate AI Insight"}
                </Button>
              );
            })()}
          </Box>
        ) : (
          <>
            <Box
              sx={{
                p: 1.5,
                borderRadius: 2,
                backgroundColor: "#F8F7FC",
                border: "1px solid #E4DFF3",
              }}
            >
              {latestInsight.headline && (
                <Typography
                  sx={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: COLORS.text,
                    mb: 0.4,
                  }}
                >
                  {latestInsight.headline}
                </Typography>
              )}
              <Typography
                sx={{
                  fontSize: 12.5,
                  lineHeight: 1.7,
                  color: COLORS.text,
                }}
              >
                {latestInsight.employee_summary}
              </Typography>
            </Box>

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
                    <Typography sx={{ color: COLORS.completed, fontSize: 14 }}>
                      ↑
                    </Typography>
                    <Typography sx={{ fontSize: 13.5, fontWeight: 700, color: COLORS.text }}>
                      Strengths
                    </Typography>
                  </Box>

                  <Divider sx={{ mb: 0.5 }} />

                  {latestInsight.strengths.length === 0 ? (
                    <Typography sx={{ py: 1.5, fontSize: 11.5, color: COLORS.muted }}>
                      No strengths listed for this period.
                    </Typography>
                  ) : (
                    latestInsight.strengths.slice(0, 3).map((item, index) => (
                      <Box
                        key={index}
                        sx={{
                          py: 0.85,
                          borderBottom:
                            index < Math.min(latestInsight.strengths.length, 3) - 1
                              ? `1px solid ${COLORS.border}`
                              : "none",
                        }}
                      >
                        <Typography sx={{ fontSize: 12.5, color: COLORS.text }}>
                          • {item}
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
                    <Typography sx={{ color: COLORS.amber, fontSize: 14 }}>
                      !
                    </Typography>
                    <Typography sx={{ fontSize: 13.5, fontWeight: 700, color: COLORS.text }}>
                      Areas to work on
                    </Typography>
                  </Box>

                  <Divider sx={{ mb: 0.5 }} />

                  {latestInsight.areas_to_work_on.length === 0 ? (
                    <Typography sx={{ py: 1.5, fontSize: 11.5, color: COLORS.muted }}>
                      No focus areas listed for this period.
                    </Typography>
                  ) : (
                    latestInsight.areas_to_work_on
                      .slice(0, 3)
                      .map((item, index) => (
                        <Box
                          key={index}
                          sx={{
                            py: 0.85,
                            borderBottom:
                              index <
                              Math.min(latestInsight.areas_to_work_on.length, 3) - 1
                                ? `1px solid ${COLORS.border}`
                                : "none",
                          }}
                        >
                          <Typography
                            sx={{
                              fontSize: 12.5,
                              fontWeight: 650,
                              color: COLORS.text,
                            }}
                          >
                            {item.area}
                          </Typography>
                          {item.suggested_action && (
                            <Typography
                              sx={{
                                mt: 0.25,
                                fontSize: 11.5,
                                color: COLORS.muted,
                              }}
                            >
                              {item.suggested_action}
                            </Typography>
                          )}
                        </Box>
                      ))
                  )}
                </Box>
              </Grid>
            </Grid>
          </>
        )}
      </CardContent>
    </Card>
  );

  const renderReviews = () => (
    <Box>
      <ReviewFilters
        years={availableYears}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        onYearChange={setSelectedYear}
        onMonthChange={setSelectedMonth}
        allowAllYears={false}
      />

      {insightsError && (
        <Alert
          severity="warning"
          onClose={() => setInsightsError("")}
          sx={{ mb: 2, fontSize: 12 }}
        >
          {insightsError}
        </Alert>
      )}

      {filteredReviews.length === 0 ? (
        <Alert severity="info">
          No performance reviews have been submitted for this period.
        </Alert>
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {filteredReviews.map((review) => {
            const reviewInsight = insightsByMonth.get(
              review.review_month.slice(0, 7),
            );

            return (
              <Card key={review.id} elevation={0} sx={cardSx}>
                <CardContent sx={{ p: { xs: 1.75, sm: 2 } }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 1,
                      mb: 1.5,
                    }}
                  >
                    <Typography sx={sectionTitleSx}>
                      {formatMonth(review.review_month)}
                    </Typography>

                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      {reviewInsight ? (
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={
                            <AutoAwesomeOutlinedIcon sx={{ fontSize: 14 }} />
                          }
                          onClick={() => setSelectedInsight(reviewInsight)}
                          sx={{
                            textTransform: "none",
                            fontSize: 11,
                            py: 0.25,
                            borderColor: "#D8CFF2",
                            color: COLORS.purple,
                            backgroundColor: "#F8F7FC",
                            "&:hover": {
                              borderColor: COLORS.purple,
                              backgroundColor: "#F1ECFC",
                            },
                          }}
                        >
                          View AI Insight
                        </Button>
                      ) : (
                        <Button
                          size="small"
                          variant="outlined"
                          disabled={Boolean(generatingMonth)}
                          startIcon={
                            generatingMonth === review.review_month ? (
                              <CircularProgress size={13} color="inherit" />
                            ) : (
                              <AutoAwesomeOutlinedIcon sx={{ fontSize: 14 }} />
                            )
                          }
                          onClick={() =>
                            handleGenerateInsight(review.review_month, true)
                          }
                          sx={{
                            textTransform: "none",
                            fontSize: 11,
                            py: 0.25,
                            borderColor: "#D8CFF2",
                            color: COLORS.purple,
                            "&:hover": {
                              borderColor: COLORS.purple,
                              backgroundColor: "#F1ECFC",
                            },
                          }}
                        >
                          {generatingMonth === review.review_month
                            ? "Generating..."
                            : "Generate AI Insight"}
                        </Button>
                      )}

                      <Typography
                        sx={{
                          fontSize: 11,
                          color: COLORS.teal,
                          backgroundColor: "#E9F7F5",
                          borderRadius: 5,
                          px: 1.15,
                          py: 0.35,
                          fontWeight: 650,
                        }}
                      >
                        Completed
                      </Typography>
                    </Box>
                  </Box>

                  <Grid container spacing={1.25}>
                    {[
                      { label: "Output Quality", value: review.output_quality },
                      { label: "Attendance", value: review.attendance },
                      { label: "Teamwork", value: review.teamwork },
                    ].map((item) => (
                      <Grid key={item.label} size={{ xs: 12, sm: 4 }}>
                        <Box
                          sx={{
                            p: 1.25,
                            borderRadius: 2,
                            backgroundColor: "#F6F8FB",
                            border: `1px solid ${COLORS.border}`,
                          }}
                        >
                          <Typography sx={{ fontSize: 11.5, color: "text.secondary" }}>
                            {item.label}
                          </Typography>
                          <Typography
                            sx={{
                              mt: 0.25,
                              fontSize: "1.1rem",
                              fontWeight: 700,
                              color: COLORS.text,
                            }}
                          >
                            {item.value}
                            <Typography
                              component="span"
                              sx={{ fontSize: 11.5, color: "text.secondary" }}
                            >
                              {" "}/ 5
                            </Typography>
                          </Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>

                  <Box sx={{ mt: 1.75 }}>
                    <Typography
                      sx={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: COLORS.text,
                        mb: 0.4,
                      }}
                    >
                      Manager feedback
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: 12,
                        color: "text.secondary",
                        lineHeight: 1.65,
                      }}
                    >
                      {review.comment}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      )}
    </Box>
  );

  const renderInsights = () => (
    <EmployeeAIInsights
      reviews={reviews}
      insights={insights}
      loading={insightsLoading}
      error={insightsError}
      generatingMonth={generatingMonth}
      onGenerateInsight={(reviewMonth) => handleGenerateInsight(reviewMonth)}
      availableYears={availableYears}
      selectedYear={selectedYear}
      selectedMonth={selectedMonth}
      onYearChange={setSelectedYear}
      onMonthChange={setSelectedMonth}
    />
  );

  const handleSectionChange = (section: Section) => {
    setActiveSection(section);
  };

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", backgroundColor: COLORS.background }}>
      <Drawer
        variant="permanent"
        sx={{
          width: DRAWER_WIDTH,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: DRAWER_WIDTH,
            boxSizing: "border-box",
            borderRight: `1px solid ${COLORS.border}`,
            backgroundColor: COLORS.navy,
            color: "#FFFFFF",
          },
        }}
      >
        <Box sx={{ px: 2.5, py: 2.5 }}>
          <Typography sx={{ fontSize: "1.1rem", fontWeight: 750 }}>
            CRYSTAL GROUP
          </Typography>
          <Typography
            sx={{
              mt: 0.5,
              fontSize: 10,
              letterSpacing: 1.3,
              color: "rgba(255,255,255,0.58)",
              fontWeight: 600,
            }}
          >
            EMPLOYEE PORTAL
          </Typography>
        </Box>

        <Divider sx={{ borderColor: "rgba(255,255,255,0.12)" }} />

        <Typography
          sx={{
            px: 2.5,
            pt: 2.5,
            pb: 1,
            fontSize: 10,
            letterSpacing: 1.2,
            fontWeight: 700,
            color: "rgba(255,255,255,0.48)",
          }}
        >
          WORKSPACE
        </Typography>

        <List sx={{ px: 1.25 }}>
          {menuItems.map((item) => {
            const selected = activeSection === item.value;

            return (
              <ListItemButton
                key={item.value}
                selected={selected}
                onClick={() => handleSectionChange(item.value)}
                sx={{
                  minHeight: 42,
                  borderRadius: 2,
                  mb: 0.5,
                  color: selected ? "#FFFFFF" : "rgba(255,255,255,0.72)",
                  "&.Mui-selected": {
                    backgroundColor: "rgba(91,137,245,0.2)",
                    color: "#FFFFFF",
                    "&:hover": { backgroundColor: "rgba(91,137,245,0.26)" },
                  },
                  "&:hover": { backgroundColor: "rgba(255,255,255,0.07)" },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 36,
                    color: selected ? "#91B2FF" : "rgba(255,255,255,0.58)",
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  slotProps={{
                    primary: { sx: { fontSize: 12.5, fontWeight: selected ? 700 : 500 } },
                  }}
                />
              </ListItemButton>
            );
          })}
        </List>

        <Box sx={{ flexGrow: 1 }} />

        <Divider sx={{ borderColor: "rgba(255,255,255,0.12)" }} />
        <List sx={{ px: 1.25, py: 1.25 }}>
          <ListItemButton
            onClick={handleLogout}
            sx={{
              borderRadius: 2,
              minHeight: 40,
              color: "rgba(255,255,255,0.72)",
              "&:hover": { backgroundColor: "rgba(255,255,255,0.07)" },
            }}
          >
            <ListItemIcon sx={{ minWidth: 36, color: "inherit" }}>
              <LogoutIcon />
            </ListItemIcon>
            <ListItemText
              primary="Logout"
              slotProps={{ primary: { sx: { fontSize: 12.5, fontWeight: 500 } } }}
            />
          </ListItemButton>
        </List>
      </Drawer>

      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <AppBar
          position="sticky"
          elevation={0}
          color="inherit"
          sx={{
            backgroundColor: "rgba(255,255,255,0.94)",
            borderBottom: `1px solid ${COLORS.border}`,
            backdropFilter: "blur(10px)",
          }}
        >
          <Toolbar sx={{ minHeight: "60px !important", justifyContent: "space-between" }}>
            <Box>
              <Typography sx={{ fontSize: 14, fontWeight: 700, color: COLORS.text }}>
                {menuItems.find((item) => item.value === activeSection)?.label}
              </Typography>
              <Typography sx={{ fontSize: 10.5, color: "text.secondary" }}>
                Crystal Group / Employee Workspace
              </Typography>
            </Box>

            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Box sx={{ textAlign: "right" }}>
                <Typography sx={{ fontSize: 12, fontWeight: 650, color: COLORS.text }}>
                  {user?.full_name}
                </Typography>
                <Typography sx={{ fontSize: 10.5, color: "text.secondary" }}>
                  Employee
                </Typography>
              </Box>
              <Avatar
                sx={{
                  width: 32,
                  height: 32,
                  fontSize: 12,
                  fontWeight: 700,
                  backgroundColor: COLORS.blue,
                }}
              >
                {user?.full_name?.charAt(0).toUpperCase()}
              </Avatar>
            </Box>
          </Toolbar>
        </AppBar>

        <Box sx={{ p: { xs: 1.75, md: 2.25 }, maxWidth: 1500, mx: "auto" }}>
          <Box sx={{ mb: 2 }}>
            {activeSection === "dashboard" && (
              <Typography
                sx={{
                  fontSize: 17,
                  fontWeight: 750,
                  color: COLORS.text,
                  letterSpacing: -0.2,
                  mb: 0.25,
                }}
              >
                {`Welcome back${user?.full_name ? `, ${user.full_name.split(" ")[0]}` : ""}`}
              </Typography>
            )}
            <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
              {pageDescription[activeSection]}
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2.5 }}>
              {error}
            </Alert>
          )}

          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
              <CircularProgress size={30} />
            </Box>
          ) : (
            <>
              {activeSection === "dashboard" && renderDashboard()}
              {activeSection === "reviews" && renderReviews()}
              {activeSection === "insights" && renderInsights()}
            </>
          )}
        </Box>
      </Box>
      {/* Employee-safe AI Insight Dialog */}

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
            fontSize: 15,
            fontWeight: 700,
            pb: 1,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <span>AI Performance Insight</span>
            <Chip
              icon={<AutoAwesomeOutlinedIcon />}
              label="AI"
              size="small"
              sx={{
                height: 22,
                backgroundColor: "#F1ECFC",
                color: COLORS.purple,
                fontWeight: 650,
                "& .MuiChip-icon": { color: COLORS.purple, fontSize: 13 },
              }}
            />
          </Box>

          <IconButton size="small" onClick={() => setSelectedInsight(null)}>
            <CloseOutlinedIcon sx={{ fontSize: 19 }} />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 2.25 }}>
          {selectedInsight && (
            <Box>
              <Typography sx={{ fontSize: 11.5, color: COLORS.muted, mb: 1.5 }}>
                {formatMonth(selectedInsight.insight_month)}
              </Typography>

              <Box
                sx={{
                  p: 2,
                  borderRadius: 2,
                  backgroundColor: "#F8F7FC",
                  border: "1px solid #E4DFF3",
                  mb: 2,
                }}
              >
                {selectedInsight.headline && (
                  <Typography
                    sx={{
                      fontSize: 14,
                      fontWeight: 700,
                      color: COLORS.text,
                      mb: 0.5,
                    }}
                  >
                    {selectedInsight.headline}
                  </Typography>
                )}

                <Typography
                  sx={{ fontSize: 12.5, lineHeight: 1.75, color: COLORS.text }}
                >
                  {selectedInsight.employee_summary}
                </Typography>
              </Box>

              <Typography sx={{ fontSize: 13, fontWeight: 700, color: COLORS.text }}>
                Strengths
              </Typography>

              {selectedInsight.strengths.map((item, index) => (
                <Typography
                  key={index}
                  sx={{ mt: 0.6, fontSize: 12.5, color: COLORS.text }}
                >
                  • {item}
                </Typography>
              ))}

              <Typography
                sx={{ mt: 2, fontSize: 13, fontWeight: 700, color: COLORS.text }}
              >
                Areas to work on
              </Typography>

              {selectedInsight.areas_to_work_on.map((item, index) => (
                <Box key={index} sx={{ mt: 1 }}>
                  <Typography
                    sx={{ fontSize: 12.5, fontWeight: 650, color: COLORS.text }}
                  >
                    {item.area}
                  </Typography>
                  {item.detail && (
                    <Typography
                      sx={{
                        mt: 0.25,
                        fontSize: 12,
                        color: COLORS.muted,
                        lineHeight: 1.6,
                      }}
                    >
                      {item.detail}
                    </Typography>
                  )}
                  {item.suggested_action && (
                    <Typography
                      sx={{ mt: 0.25, fontSize: 12, color: COLORS.text }}
                    >
                      Next step: {item.suggested_action}
                    </Typography>
                  )}
                </Box>
              ))}
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
};

const StackLegend = () => (
  <Box
    sx={{
      display: "flex",
      justifyContent: "center",
      flexWrap: "wrap",
      gap: { xs: 1.5, sm: 2.5 },
      mt: 1,
    }}
  >
    {[
      { label: "Output Quality", color: COLORS.blue },
      { label: "Attendance", color: COLORS.teal },
      { label: "Teamwork", color: COLORS.amber },
    ].map((item) => (
      <Box key={item.label} sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
        <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: item.color }} />
        <Typography variant="caption" color="text.secondary">
          {item.label}
        </Typography>
      </Box>
    ))}
  </Box>
);

export default EmployeeDashboard;
