
import { useCallback, useEffect, useMemo, useState } from "react";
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
  Divider,
  Drawer,
  FormControl,
  Grid,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Select,
  Snackbar,
  Toolbar,
  Typography,
} from "@mui/material";

import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

import { getSession } from "../auth/session";
import { logout } from "../auth/authUtils";

import {
  getManagerDashboardData,
  getMonthlyPerformanceTrends,
  getManagerDashboardInsights,
} from "./managerService";

import { getAvailableReviewYears } from "../../services/reviewService";

import type { DashboardInsights } from "../../services/insightService";

import ReviewList from "./ReviewList";
import AIInsights from "./AIInsights";
import TeamInsights from "./TeamInsights";

const DRAWER_WIDTH = 230;

const COLORS = {
  navy: "#172B4D",
  blue: "#356AE6",
  teal: "#0F9D91",
  purple: "#8264C8",
  background: "#F5F7FA",
  border: "#E6EAF0",
  muted: "#718096",
  text: "#243247",
  completed: "#18866F",
  pending: "#D99A32",
  danger: "#C44949",
};

const MONTHS = [
  { value: "all", label: "All months" },
  { value: "01", label: "January" },
  { value: "02", label: "February" },
  { value: "03", label: "March" },
  { value: "04", label: "April" },
  { value: "05", label: "May" },
  { value: "06", label: "June" },
  { value: "07", label: "July" },
  { value: "08", label: "August" },
  { value: "09", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

const menuItems = [
  {
    label: "Dashboard Overview",
    icon: <DashboardOutlinedIcon />,
  },
  {
    label: "Monthly Reviews",
    icon: <RateReviewOutlinedIcon />,
  },
  {
    label: "AI Insights",
    icon: <AutoAwesomeOutlinedIcon />,
  },
  {
    label: "Team Insights",
    icon: <GroupsOutlinedIcon />,
  },
];

const cardSx = {
  height: "100%",
  border: `1px solid ${COLORS.border}`,
  borderRadius: 2.5,
  boxShadow: "0 2px 8px rgba(25, 42, 70, 0.035)",
  backgroundColor: "#FFFFFF",
};

const sectionTitleSx = {
  fontSize: 15,
  fontWeight: 700,
  color: COLORS.text,
};

const subtitleSx = {
  fontSize: 11.5,
  color: COLORS.muted,
};

const ManagerDashboard = () => {
  const navigate = useNavigate();
  const user = getSession();

  const [activePage, setActivePage] = useState("Dashboard Overview");

  const [dashboard, setDashboard] = useState<Awaited<
    ReturnType<typeof getManagerDashboardData>
  > | null>(null);

  const [monthlyTrends, setMonthlyTrends] = useState<
    Awaited<ReturnType<typeof getMonthlyPerformanceTrends>>
  >([]);

  const [dashboardInsights, setDashboardInsights] =
    useState<DashboardInsights | null>(null);

  const [loading, setLoading] = useState(true);
  const [insightsLoading, setInsightsLoading] = useState(false);

  const [error, setError] = useState("");
  const [insightsError, setInsightsError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);
  const [insightsRefreshKey, setInsightsRefreshKey] = useState(0);

  const [selectedYear, setSelectedYear] = useState(
    String(new Date().getFullYear()),
  );

  const [selectedMonth, setSelectedMonth] = useState("all");

  const [availableYears, setAvailableYears] = useState<string[]>([]);
  const [notificationOpen, setNotificationOpen] = useState(false);

  // --------------------------------------------------
  // Load dashboard data
  // --------------------------------------------------

  const loadDashboard = useCallback(async () => {
    try {
      setError("");

      const period = {
        year: selectedYear,
        month: selectedMonth,
      };

      const [dashboardData, trendData, years] = await Promise.all([
        getManagerDashboardData(period),
        getMonthlyPerformanceTrends(period),
        getAvailableReviewYears(),
      ]);

      setDashboard(dashboardData);
      setMonthlyTrends(trendData);

      const currentYear = String(new Date().getFullYear());

      setAvailableYears(
        Array.from(new Set([...years, currentYear])).sort(
          (a, b) => Number(b) - Number(a),
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load dashboard.",
      );
    } finally {
      setLoading(false);
    }
  }, [selectedYear, selectedMonth]);

  useEffect(() => {
    if (!user) {
      navigate("/", { replace: true });
      return;
    }

    loadDashboard();
  }, [user?.id, navigate, loadDashboard, refreshKey]);

  // --------------------------------------------------
  // Load saved AI insights
  // --------------------------------------------------

  useEffect(() => {
    if (!user) return;

    let isActive = true;

    const loadInsights = async () => {
      try {
        setInsightsLoading(true);
        setInsightsError("");

        const result = await getManagerDashboardInsights({
          year: selectedYear,
          month: selectedMonth,
        });

        if (isActive) {
          setDashboardInsights(result);
        }
      } catch (err) {
        if (isActive) {
          setInsightsError(
            err instanceof Error
              ? err.message
              : "Unable to load dashboard insights.",
          );
        }
      } finally {
        if (isActive) {
          setInsightsLoading(false);
        }
      }
    };

    loadInsights();

    return () => {
      isActive = false;
    };
  }, [
    user?.id,
    selectedYear,
    selectedMonth,
    insightsRefreshKey,
  ]);

  // --------------------------------------------------
  // Review actions
  // --------------------------------------------------

  const handleLogout = () => logout(navigate);

  const handleReviewSuccess = () => {
    setRefreshKey((previous) => previous + 1);
    setInsightsRefreshKey((previous) => previous + 1);
    setNotificationOpen(true);
  };

  const getReviewMonth = () => {
    const now = new Date();

    const month =
      selectedMonth !== "all"
        ? selectedMonth
        : String(now.getMonth() + 1).padStart(2, "0");

    return `${selectedYear}-${month}-01`;
  };

  // --------------------------------------------------
  // Dashboard calculations
  // --------------------------------------------------

  const totalEmployees = dashboard?.totalEmployees ?? 0;
  const completedReviews = dashboard?.completedReviews ?? 0;
  const pendingReviews = dashboard?.pendingReviews ?? 0;

  const employeeInsights =
    dashboardInsights?.employee_insights ?? [];

  const teamReport = dashboardInsights?.team_report?.report;

  const topPerformers = teamReport?.top_performers ?? [];
  const employeesNeedingSupport = teamReport?.needs_support ?? [];

  const needsAttentionCount = employeeInsights.filter(
    (item) => item.status === "needs_attention",
  ).length;

  const completionRate = totalEmployees
    ? Math.round((completedReviews / totalEmployees) * 100)
    : 0;

  // Biggest improvements and declines.

  const biggestMovers = useMemo(() => {
    const withChanges = employeeInsights.filter(
      (item) => item.facts.change !== null,
    );

    const improvements = withChanges
      .filter((item) => (item.facts.change ?? 0) > 0)
      .sort(
        (a, b) =>
          (b.facts.change ?? 0) - (a.facts.change ?? 0),
      )
      .slice(0, 2);

    const declines = withChanges
      .filter((item) => (item.facts.change ?? 0) < 0)
      .sort(
        (a, b) =>
          (a.facts.change ?? 0) - (b.facts.change ?? 0),
      )
      .slice(0, 2);

    return [...improvements, ...declines];
  }, [employeeInsights]);

  // Calculate dimension averages using each employee's latest
  // history entry and compare with their previous history entry.

  const dimensionSummary = useMemo(() => {
    const dimensions = [
      {
        key: "output_quality",
        label: "Output quality",
        color: COLORS.blue,
      },
      {
        key: "teamwork",
        label: "Teamwork",
        color: COLORS.purple,
      },
      {
        key: "attendance",
        label: "Attendance",
        color: COLORS.teal,
      },
    ] as const;

    return dimensions.map((dimension) => {
      const currentScores: number[] = [];
      const previousScores: number[] = [];

      employeeInsights.forEach((employee) => {
        const history = [...employee.facts.history].sort(
          (a, b) => a.month.localeCompare(b.month),
        );

        const currentIndex = history.findIndex(
          (entry) => entry.month === employee.insight_month,
        );

        const latestIndex =
          currentIndex >= 0 ? currentIndex : history.length - 1;

        if (latestIndex < 0) return;

        const current = history[latestIndex];
        const previous = history[latestIndex - 1];

        currentScores.push(current[dimension.key]);

        if (previous) {
          previousScores.push(previous[dimension.key]);
        }
      });

      const average = currentScores.length
        ? currentScores.reduce((sum, score) => sum + score, 0) /
          currentScores.length
        : 0;

      const previousAverage = previousScores.length
        ? previousScores.reduce((sum, score) => sum + score, 0) /
          previousScores.length
        : null;

      return {
        ...dimension,
        average: Number(average.toFixed(1)),
        change:
          previousAverage === null
            ? null
            : Number((average - previousAverage).toFixed(1)),
        hasData: currentScores.length > 0,
      };
    });
  }, [employeeInsights]);

  const weakestDimension = useMemo(
    () =>
      [...dimensionSummary]
        .filter((item) => item.hasData)
        .sort((a, b) => a.average - b.average)[0],
    [dimensionSummary],
  );

  const statistics = [
    {
      label: "Total employees",
      value: totalEmployees,
      description: "In your team",
      color: COLORS.blue,
      background: "#EEF3FF",
      icon: <GroupsOutlinedIcon />,
    },
    {
      label: "Reviews completed",
      value: completedReviews,
      description: "Employees reviewed",
      color: COLORS.completed,
      background: "#E9F7F2",
      icon: <RateReviewOutlinedIcon />,
    },
    {
      label: "Pending reviews",
      value: pendingReviews,
      description: "Reviews remaining",
      color: COLORS.pending,
      background: "#FBF4E8",
      icon: <RateReviewOutlinedIcon />,
    },
    {
      label: "Needs attention",
      value: needsAttentionCount,
      description: "Flagged by trends",
      color: COLORS.danger,
      background: "#FCEEEE",
      icon: <AutoAwesomeOutlinedIcon />,
    },
  ];

  const reviewChartData = [
    {
      name: "Completed",
      value: completedReviews,
      fill: COLORS.completed,
    },
    {
      name: "Pending",
      value: pendingReviews,
      fill: COLORS.pending,
    },
  ];

  const periodLabel =
    selectedMonth === "all"
      ? `${selectedYear} full year`
      : `${MONTHS.find((month) => month.value === selectedMonth)?.label} ${selectedYear}`;

  // --------------------------------------------------
  // Period filters
  // --------------------------------------------------

  const renderPeriodFilters = () => (
    <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
      <FormControl size="small" sx={{ minWidth: 115 }}>
        <Select
          value={selectedYear}
          onChange={(event) => setSelectedYear(event.target.value)}
          sx={{
            backgroundColor: "#FFFFFF",
            borderRadius: 2,
            fontSize: 12.5,
          }}
        >
          {availableYears.map((year) => (
            <MenuItem key={year} value={year} sx={{ fontSize: 12.5 }}>
              {year}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl size="small" sx={{ minWidth: 145 }}>
        <Select
          value={selectedMonth}
          onChange={(event) => setSelectedMonth(event.target.value)}
          sx={{
            backgroundColor: "#FFFFFF",
            borderRadius: 2,
            fontSize: 12.5,
          }}
        >
          {MONTHS.map((month) => (
            <MenuItem
              key={month.value}
              value={month.value}
              sx={{ fontSize: 12.5 }}
            >
              {month.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );

  // --------------------------------------------------
  // Statistics cards
  // --------------------------------------------------

  const renderStatistics = () => (
    <Grid container spacing={1.75}>
      {statistics.map((stat) => (
        <Grid key={stat.label} size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card elevation={0} sx={cardSx}>
            <CardContent sx={{ p: 2.25, "&:last-child": { pb: 2.25 } }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <Box>
                  <Typography sx={{ fontSize: 12.5, color: "text.secondary" }}>
                    {stat.label}
                  </Typography>

                  <Typography
                    sx={{
                      mt: 0.5,
                      fontSize: 26,
                      lineHeight: 1.3,
                      fontWeight: 750,
                      color: COLORS.text,
                    }}
                  >
                    {stat.value}
                  </Typography>

                  <Typography
                    sx={{ mt: 0.25, fontSize: 11.5, color: "text.secondary" }}
                  >
                    {stat.description}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: "50%",
                    display: "grid",
                    placeItems: "center",
                    color: stat.color,
                    backgroundColor: stat.background,
                    flexShrink: 0,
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
  );

  // --------------------------------------------------
  // AI Highlights
  // --------------------------------------------------

  const renderAIHighlights = () => (
    <Card elevation={0} sx={{ ...cardSx, mt: 2 }}>
      <CardContent sx={{ p: { xs: 1.75, md: 2.5 } }}>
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
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 1.25,
            }}
          >
            <Typography sx={{ fontSize: 18, fontWeight: 750, color: COLORS.text }}>
              AI highlights
            </Typography>

            <Chip
              icon={<AutoAwesomeOutlinedIcon />}
              label="AI"
              size="small"
              sx={{
                height: 25,
                backgroundColor: "#F1ECFC",
                color: COLORS.purple,
                fontWeight: 650,
                "& .MuiChip-icon": { color: COLORS.purple, fontSize: 15 },
              }}
            />

            <Typography sx={{ fontSize: 13, color: COLORS.muted }}>
              {periodLabel}
            </Typography>
          </Box>

          <Button
            size="small"
            onClick={() => setActivePage("Team Insights")}
            sx={{
              textTransform: "none",
              fontSize: 12.5,
              color: COLORS.blue,
            }}
          >
            View full report
          </Button>
        </Box>

        {insightsLoading ? (
          <Box
            sx={{
              minHeight: 115,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 1.5,
            }}
          >
            <CircularProgress size={20} />
            <Typography variant="body2" color="text.secondary">
              Loading saved insights...
            </Typography>
          </Box>
        ) : insightsError ? (
          <Alert severity="warning" sx={{ fontSize: 12 }}>
            {insightsError}
          </Alert>
        ) : !teamReport && employeeInsights.length === 0 ? (
          <Box
            sx={{
              p: 2,
              borderRadius: 2,
              backgroundColor: "#F8F7FC",
              border: "1px solid #E4DFF3",
            }}
          >
            <Typography sx={{ fontSize: 12.5, color: COLORS.muted }}>
              No saved AI report is available for this period. Generate a
              team report from Team Insights to see the highlights here.
            </Typography>
          </Box>
        ) : (
          <>
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                backgroundColor: "#F8F7FC",
                border: "1px solid #E4DFF3",
              }}
            >
              <Typography
                sx={{
                  fontSize: 13.5,
                  lineHeight: 1.8,
                  color: COLORS.text,
                }}
              >
                {teamReport?.team_summary ??
                  "A team summary is not available for this period yet."}
              </Typography>
            </Box>

            <Grid container spacing={1.75} sx={{ mt: 0.1 }}>
              {/* Top performers */}

              <Grid size={{ xs: 12, md: 6 }}>
                <Box
                  sx={{
                    height: "100%",
                    p: 2,
                    border: `1px solid ${COLORS.border}`,
                    borderRadius: 2,
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      mb: 1,
                    }}
                  >
                    <Typography sx={{ color: COLORS.completed, fontSize: 15 }}>
                      ↑
                    </Typography>

                    <Typography sx={sectionTitleSx}>
                      Top performers
                    </Typography>
                  </Box>

                  <Divider sx={{ mb: 0.5 }} />

                  {topPerformers.length === 0 ? (
                    <Typography sx={{ py: 1.5, ...subtitleSx }}>
                      No top performer data available.
                    </Typography>
                  ) : (
                    topPerformers.slice(0, 3).map((person, index) => (
                      <Box
                        key={person.employee_id}
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 1,
                          py: 0.85,
                          borderBottom: `1px solid ${COLORS.border}`,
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
                          <Typography
                            sx={{ color: COLORS.blue, fontSize: 14 }}
                          >
                            {index + 1}
                          </Typography>

                          <Typography
                            sx={{
                              fontSize: 12.5,
                              color: COLORS.text,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {person.name}
                          </Typography>
                        </Box>

                        <Chip
                          label={person.average.toFixed(1)}
                          size="small"
                          sx={{
                            height: 24,
                            minWidth: 48,
                            backgroundColor: "#E8F6F1",
                            color: COLORS.completed,
                            fontWeight: 700,
                            borderRadius: 1.5,
                          }}
                        />
                      </Box>
                    ))
                  )}

                  {topPerformers.length > 3 && (
                    <Typography sx={{ mt: 1, ...subtitleSx }}>
                      Plus {topPerformers.length - 3} more, each with an AI
                      reason
                    </Typography>
                  )}
                </Box>
              </Grid>

              {/* Needs support */}

              <Grid size={{ xs: 12, md: 6 }}>
                <Box
                  sx={{
                    height: "100%",
                    p: 2,
                    border: `1px solid ${COLORS.border}`,
                    borderRadius: 2,
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      mb: 1,
                    }}
                  >
                    <Typography sx={{ color: COLORS.pending, fontSize: 15 }}>
                      !
                    </Typography>

                    <Typography sx={sectionTitleSx}>
                      Needs support
                    </Typography>
                  </Box>

                  <Divider sx={{ mb: 0.5 }} />

                  {employeesNeedingSupport.length === 0 ? (
                    <Typography sx={{ py: 1.5, ...subtitleSx }}>
                      No employees currently flagged for additional support.
                    </Typography>
                  ) : (
                    employeesNeedingSupport
                      .slice(0, 3)
                      .map((person, index) => (
                        <Box
                          key={person.employee_id}
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 1,
                            py: 0.85,
                            borderBottom: `1px solid ${COLORS.border}`,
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
                            <Typography
                              sx={{ color: COLORS.muted, fontSize: 14 }}
                            >
                              {index + 1}
                            </Typography>

                            <Typography
                              sx={{
                                fontSize: 12.5,
                                color: COLORS.text,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {person.name}
                            </Typography>
                          </Box>

                          <Chip
                            label={person.average.toFixed(1)}
                            size="small"
                            sx={{
                              height: 24,
                              minWidth: 48,
                              backgroundColor:
                                person.average < 3
                                  ? "#FCECEC"
                                  : "#FBF4E8",
                              color:
                                person.average < 3
                                  ? COLORS.danger
                                  : "#A87519",
                              fontWeight: 700,
                              borderRadius: 1.5,
                            }}
                          />
                        </Box>
                      ))
                  )}

                  {employeesNeedingSupport.length > 3 && (
                    <Typography sx={{ mt: 1, ...subtitleSx }}>
                      Plus {employeesNeedingSupport.length - 3} more, each
                      with focus areas
                    </Typography>
                  )}
                </Box>
              </Grid>
            </Grid>
          </>
        )}
      </CardContent>
    </Card>
  );

  // --------------------------------------------------
  // Biggest Movers
  // --------------------------------------------------

  // const renderBiggestMovers = () => (
  //   <Card elevation={0} sx={cardSx}>
  //     <CardContent sx={{ p: 2.25 }}>
  //       <Typography sx={sectionTitleSx}>Biggest movers</Typography>

  //       <Typography sx={{ ...subtitleSx, mb: 1.5 }}>
  //         First to last month
  //       </Typography>

  //       {insightsLoading ? (
  //         <CircularProgress size={18} />
  //       ) : biggestMovers.length === 0 ? (
  //         <Typography sx={{ py: 2, ...subtitleSx }}>
  //           Not enough previous review data to identify performance changes.
  //         </Typography>
  //       ) : (
  //         <Box>
  //           {biggestMovers.map((person, index) => {
  //             const change = person.facts.change ?? 0;
  //             const improved = change > 0;

  //             return (
  //               <Box
  //                 key={person.employee_id}
  //                 sx={{
  //                   display: "flex",
  //                   alignItems: "center",
  //                   justifyContent: "space-between",
  //                   gap: 1,
  //                   py: 1,
  //                   borderBottom:
  //                     index === 1
  //                       ? `1px solid ${COLORS.border}`
  //                       : "none",
  //                 }}
  //               >
  //                 <Typography
  //                   sx={{
  //                     fontSize: 12.5,
  //                     color: COLORS.text,
  //                     overflow: "hidden",
  //                     textOverflow: "ellipsis",
  //                     whiteSpace: "nowrap",
  //                   }}
  //                 >
  //                   {person.employee_name}
  //                 </Typography>

  //                 <Typography
  //                   sx={{
  //                     fontSize: 12.5,
  //                     fontWeight: 600,
  //                     color: improved ? COLORS.completed : COLORS.danger,
  //                     whiteSpace: "nowrap",
  //                   }}
  //                 >
  //                   {improved ? "↑" : "↓"}{" "}
  //                   {improved ? "+" : ""}
  //                   {change.toFixed(1)}
  //                 </Typography>
  //               </Box>
  //             );
  //           })}
  //         </Box>
  //       )}
  //     </CardContent>
  //   </Card>
  // );

  // --------------------------------------------------
  // Team's Weakest Area
  // --------------------------------------------------

  // const renderWeakestArea = () => (
  //   <Card elevation={0} sx={cardSx}>
  //     <CardContent sx={{ p: 2.25 }}>
  //       <Typography sx={sectionTitleSx}>Team's weakest area</Typography>

  //       <Typography sx={{ ...subtitleSx, mb: 1.5 }}>
  //         Average score, change vs last period
  //       </Typography>

  //       {insightsLoading ? (
  //         <CircularProgress size={18} />
  //       ) : !dimensionSummary.some((item) => item.hasData) ? (
  //         <Typography sx={{ py: 2, ...subtitleSx }}>
  //           Dimension averages will appear when employee review history is
  //           available.
  //         </Typography>
  //       ) : (
  //         <Box>
  //           {dimensionSummary.map((dimension) => {
  //             const isWeakest =
  //               dimension.key === weakestDimension?.key;

  //             return (
  //               <Box key={dimension.key} sx={{ mb: 1.4 }}>
  //                 <Box
  //                   sx={{
  //                     display: "flex",
  //                     justifyContent: "space-between",
  //                     alignItems: "center",
  //                     gap: 1,
  //                   }}
  //                 >
  //                   <Typography
  //                     sx={{
  //                       fontSize: 12.5,
  //                       color: isWeakest ? COLORS.danger : COLORS.text,
  //                       fontWeight: isWeakest ? 650 : 400,
  //                     }}
  //                   >
  //                     {dimension.label}
  //                   </Typography>

  //                   <Typography
  //                     sx={{
  //                       fontSize: 12.5,
  //                       color: isWeakest ? COLORS.danger : COLORS.text,
  //                       fontWeight: 500,
  //                       whiteSpace: "nowrap",
  //                     }}
  //                   >
  //                     {dimension.hasData
  //                       ? dimension.average.toFixed(1)
  //                       : "—"}
  //                     {dimension.change !== null && isWeakest
  //                       ? `, ${dimension.change > 0 ? "up" : "down"} ${Math.abs(dimension.change).toFixed(1)}`
  //                       : ""}
  //                   </Typography>
  //                 </Box>

  //                 <Box
  //                   sx={{
  //                     mt: 0.45,
  //                     height: 8,
  //                     borderRadius: 5,
  //                     backgroundColor: "#EDF0F3",
  //                     overflow: "hidden",
  //                   }}
  //                 >
  //                   <Box
  //                     sx={{
  //                       width: `${Math.max(0, Math.min(100, (dimension.average / 5) * 100))}%`,
  //                       height: "100%",
  //                       borderRadius: 5,
  //                       backgroundColor: dimension.color,
  //                     }}
  //                   />
  //                 </Box>
  //               </Box>
  //             );
  //           })}

  //           {weakestDimension && (
  //             <Typography
  //               sx={{
  //                 mt: 0.5,
  //                 fontSize: 11.5,
  //                 lineHeight: 1.6,
  //                 color: COLORS.muted,
  //               }}
  //             >
  //               Lowest team average: {weakestDimension.label}.
  //             </Typography>
  //           )}
  //         </Box>
  //       )}
  //     </CardContent>
  //   </Card>
  // );

  // --------------------------------------------------
  // Comment Themes
  // --------------------------------------------------

  // const renderCommentThemes = () => (
  //   <Card elevation={0} sx={cardSx}>
  //     <CardContent sx={{ p: 2.25 }}>
  //       <Box
  //         sx={{
  //           display: "flex",
  //           alignItems: "center",
  //           justifyContent: "space-between",
  //           gap: 1,
  //         }}
  //       >
  //         <Typography sx={sectionTitleSx}>Comment themes</Typography>

  //         <Chip
  //           icon={<AutoAwesomeOutlinedIcon />}
  //           label="AI"
  //           size="small"
  //           sx={{
  //             height: 23,
  //             backgroundColor: "#F1ECFC",
  //             color: COLORS.purple,
  //             fontWeight: 650,
  //             "& .MuiChip-icon": {
  //               color: COLORS.purple,
  //               fontSize: 14,
  //             },
  //           }}
  //         />
  //       </Box>

  //       <Typography sx={{ ...subtitleSx, mt: 0.35, mb: 2 }}>
  //         Recurring topics in manager comments
  //       </Typography>

  //       <Box
  //         sx={{
  //           minHeight: 125,
  //           display: "flex",
  //           flexDirection: "column",
  //           justifyContent: "center",
  //         }}
  //       >
  //         <Typography
  //           sx={{
  //             fontSize: 12,
  //             color: COLORS.muted,
  //             lineHeight: 1.7,
  //           }}
  //         >
  //           Comment themes are not currently returned by the dashboard
  //           insights service.
  //         </Typography>

  //         <Typography
  //           sx={{
  //             mt: 1,
  //             fontSize: 11,
  //             color: COLORS.muted,
  //           }}
  //         >
  //           Requires comment-theme data from the AI report.
  //         </Typography>
  //       </Box>
  //     </CardContent>
  //   </Card>
  // );

  // --------------------------------------------------
  // Review Completion Chart
  // --------------------------------------------------

  const renderReviewCompletionChart = () => (
    <Card elevation={0} sx={cardSx}>
      <CardContent sx={{ p: 2.25 }}>
        <Typography sx={sectionTitleSx}>Review completion</Typography>

        <Typography sx={subtitleSx}>
          Review status for the selected period
        </Typography>

        {totalEmployees === 0 ? (
          <Box
            sx={{
              height: 250,
              display: "grid",
              placeItems: "center",
            }}
          >
            <Typography variant="body2" color="text.secondary">
              No employees available.
            </Typography>
          </Box>
        ) : (
          <>
            <Box sx={{ width: "100%", height: 235, mt: 1 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={reviewChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={3}
                    stroke="none"
                    label={({ name, percent }) =>
                      `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      borderRadius: 8,
                      border: `1px solid ${COLORS.border}`,
                      fontSize: 11,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </Box>

            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                flexWrap: "wrap",
                gap: 2,
              }}
            >
              {reviewChartData.map((item) => (
                <Box
                  key={item.name}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 0.75,
                  }}
                >
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      backgroundColor: item.fill,
                    }}
                  />

                  <Typography sx={subtitleSx}>
                    {item.name}: {item.value}
                  </Typography>
                </Box>
              ))}
            </Box>
          </>
        )}
      </CardContent>
    </Card>
  );

  // --------------------------------------------------
  // Performance Trends Chart
  // --------------------------------------------------

  const renderPerformanceTrendsChart = () => (
    <Card elevation={0} sx={cardSx}>
      <CardContent sx={{ p: 2.25 }}>
        <Typography sx={sectionTitleSx}>Performance trends</Typography>

        <Typography sx={subtitleSx}>
          Monthly average scores for the selected period
        </Typography>

        {monthlyTrends.length === 0 ? (
          <Box
            sx={{
              height: 250,
              display: "grid",
              placeItems: "center",
            }}
          >
            <Typography variant="body2" color="text.secondary">
              No historical review data available yet.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ width: "100%", height: 260, mt: 1 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyTrends}
                margin={{ top: 8, right: 5, left: -22, bottom: 4 }}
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
                    borderRadius: 8,
                    border: `1px solid ${COLORS.border}`,
                    fontSize: 11,
                  }}
                />

                <Bar
                  dataKey="outputQuality"
                  name="Output Quality"
                  fill={COLORS.blue}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={22}
                />

                <Bar
                  dataKey="attendance"
                  name="Attendance"
                  fill={COLORS.teal}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={22}
                />

                <Bar
                  dataKey="teamwork"
                  name="Teamwork"
                  fill={COLORS.purple}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={22}
                />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        )}
      </CardContent>
    </Card>
  );

  // --------------------------------------------------
  // Dashboard Overview
  // --------------------------------------------------

  const renderOverview = () => (
    <Box>
      {renderStatistics()}

      <Box sx={{ mt: 2 }}>
        {renderPeriodFilters()}
      </Box>

      {renderAIHighlights()}

      {/* <Grid container spacing={1.75} sx={{ mt: 0.1 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          {renderBiggestMovers()}
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          {renderWeakestArea()}
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          {renderCommentThemes()}
        </Grid>
      </Grid> */}

      <Grid container spacing={1.75} sx={{ mt: 0.1 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          {renderReviewCompletionChart()}
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          {renderPerformanceTrendsChart()}
        </Grid>
      </Grid>
    </Box>
  );

  // --------------------------------------------------
  // Page content
  // --------------------------------------------------

  const renderContent = () => {
    switch (activePage) {
      case "Dashboard Overview":
        return renderOverview();

      case "Monthly Reviews":
        return (
          <ReviewList
            employees={dashboard?.employees ?? []}
            managerId={user?.id ?? ""}
            reviewMonth={getReviewMonth()}
            refreshKey={refreshKey}
            years={availableYears}
            selectedYear={selectedYear}
            selectedMonth={selectedMonth}
            onYearChange={setSelectedYear}
            onMonthChange={setSelectedMonth}
            onReviewSuccess={handleReviewSuccess}
          />
        );

      case "AI Insights":
        return <AIInsights employees={dashboard?.employees ?? []} />;

      case "Team Insights":
        return <TeamInsights />;

      default:
        return null;
    }
  };

  // --------------------------------------------------
  // Loading
  // --------------------------------------------------

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: COLORS.background,
        }}
      >
        <CircularProgress size={28} />
      </Box>
    );
  }

  // --------------------------------------------------
  // Main layout
  // --------------------------------------------------

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        backgroundColor: COLORS.background,
      }}
    >
      {/* Sidebar */}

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
            PERFORMANCE TRACKER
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
            const selected = activePage === item.label;

            return (
              <ListItemButton
                key={item.label}
                selected={selected}
                onClick={() => setActivePage(item.label)}
                sx={{
                  minHeight: 42,
                  borderRadius: 2,
                  mb: 0.5,
                  color: selected
                    ? "#FFFFFF"
                    : "rgba(255,255,255,0.72)",
                  "&.Mui-selected": {
                    backgroundColor: "rgba(91,137,245,0.2)",
                    color: "#FFFFFF",
                    "&:hover": {
                      backgroundColor: "rgba(91,137,245,0.26)",
                    },
                  },
                  "&:hover": {
                    backgroundColor: "rgba(255,255,255,0.07)",
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 36,
                    color: selected
                      ? "#91B2FF"
                      : "rgba(255,255,255,0.58)",
                  }}
                >
                  {item.icon}
                </ListItemIcon>

                <ListItemText
                  primary={item.label}
                  slotProps={{
                    primary: {
                      sx: {
                        fontSize: 12.5,
                        fontWeight: selected ? 700 : 500,
                      },
                    },
                  }}
                />
              </ListItemButton>
            );
          })}
        </List>

        <Box sx={{ flexGrow: 1 }} />

        <Divider sx={{ borderColor: "rgba(255,255,255,0.12)" }} />

        <Box sx={{ p: 1.25 }}>
          <Button
            fullWidth
            color="inherit"
            startIcon={<LogoutOutlinedIcon />}
            onClick={handleLogout}
            sx={{
              justifyContent: "flex-start",
              minHeight: 40,
              px: 1.5,
              borderRadius: 2,
              color: "rgba(255,255,255,0.72)",
              textTransform: "none",
              fontSize: 12.5,
              "&:hover": {
                backgroundColor: "rgba(255,255,255,0.07)",
              },
            }}
          >
            Logout
          </Button>
        </Box>
      </Drawer>

      {/* Main content */}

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
          <Toolbar
            sx={{
              justifyContent: "space-between",
              minHeight: "60px !important",
            }}
          >
            <Box>
              <Typography
                sx={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: COLORS.text,
                }}
              >
                {activePage}
              </Typography>

              <Typography sx={{ fontSize: 10.5, color: "text.secondary" }}>
                Crystal Group / Manager Workspace
              </Typography>
            </Box>

            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Box sx={{ textAlign: "right" }}>
                <Typography
                  sx={{
                    fontSize: 12,
                    fontWeight: 650,
                    color: COLORS.text,
                  }}
                >
                  {user?.full_name}
                </Typography>

                <Typography sx={{ fontSize: 10.5, color: "text.secondary" }}>
                  Manager
                </Typography>
              </Box>

              <Avatar
                sx={{
                  width: 32,
                  height: 32,
                  fontSize: 13,
                  fontWeight: 700,
                  backgroundColor: COLORS.blue,
                }}
              >
                {user?.full_name?.charAt(0).toUpperCase()}
              </Avatar>
            </Box>
          </Toolbar>
        </AppBar>

        <Box
          sx={{
            p: { xs: 1.5, md: 2.5 },
            maxWidth: 1500,
            mx: "auto",
          }}
        >
          {error && (
            <Alert severity="error" sx={{ fontSize: 12, mb: 1.5 }}>
              {error}
            </Alert>
          )}

          {renderContent()}
        </Box>
      </Box>

      {/* Review success notification */}

      <Snackbar
        open={notificationOpen}
        autoHideDuration={3500}
        onClose={() => setNotificationOpen(false)}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setNotificationOpen(false)}
          sx={{ fontSize: 12 }}
        >
          Performance review submitted successfully.
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default ManagerDashboard;
