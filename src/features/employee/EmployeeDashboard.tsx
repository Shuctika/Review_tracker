
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Drawer,
  Grid,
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
  getEmployeeReviews,
  type EmployeeReview,
} from "./employeeService";
import ReviewFilters from "../../components/ReviewFilters";
import { logout } from "../auth/authUtils";

const DRAWER_WIDTH = 248;

type Section = "dashboard" | "reviews" | "insights";

const COLORS = {
  navy: "#172B4D",
  blue: "#356AE6",
  teal: "#0F9D91",
  amber: "#D99A32",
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
  borderRadius: 3,
  boxShadow: "0 2px 10px rgba(25, 42, 70, 0.035)",
  backgroundColor: "#FFFFFF",
};

const sectionTitleSx = {
  fontSize: "1.05rem",
  fontWeight: 700,
  color: COLORS.text,
};

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const user = getSession();

  const [selectedYear, setSelectedYear] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [activeSection, setActiveSection] = useState<Section>("dashboard");

  const [reviews, setReviews] = useState<EmployeeReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const availableYears = useMemo(
    () =>
      [...new Set(reviews.map((review) => review.review_month.slice(0, 4)))].sort(
        (a, b) => b.localeCompare(a),
      ),
    [reviews],
  );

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

  useEffect(() => {
    if (!user) {
      navigate("/", { replace: true });
      return;
    }

    let active = true;

    const loadReviews = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getEmployeeReviews(user.id);

        if (active) setReviews(data);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load performance reviews.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadReviews();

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

  const handleLogout = () => logout(navigate);

  const pageDescription = {
    dashboard: "A summary of your performance and recent evaluations.",
    reviews: "Your monthly evaluation history and manager feedback.",
    insights: "Performance observations and opportunities for growth.",
  };

  const renderDashboard = () => (
    <Box>
      <Box sx={{ mb: 2.5 }}>
        <Typography sx={sectionTitleSx}>Performance overview</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Track your progress across review periods.
        </Typography>
      </Box>

      <ReviewFilters
        years={availableYears}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        onYearChange={setSelectedYear}
        onMonthChange={setSelectedMonth}
      />

      <Grid container spacing={2.5} sx={{ mt: 0.5 }}>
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
              <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 2,
                  }}
                >
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      {stat.label}
                    </Typography>
                    <Typography
                      sx={{
                        mt: 1,
                        fontSize: "1.55rem",
                        lineHeight: 1.3,
                        fontWeight: 700,
                        color: COLORS.text,
                      }}
                    >
                      {stat.value}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block", mt: 0.5 }}
                    >
                      {stat.description}
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 2.5,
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

      <Grid container spacing={2.5} sx={{ mt: 0.25 }}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card elevation={0} sx={cardSx}>
            <CardContent sx={{ p: 2.75 }}>
              <Typography sx={sectionTitleSx}>
                Latest month performance
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Based on your most recent review in this period.
              </Typography>

              {latestReview ? (
                <Box sx={{ mt: 3, textAlign: "center" }}>
                  <Box
                    component="svg"
                    viewBox="0 0 200 115"
                    sx={{ width: "100%", maxWidth: 260 }}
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
                      fontSize: "2rem",
                      fontWeight: 750,
                      lineHeight: 1.2,
                      color: performanceColor,
                      mt: -1.5,
                    }}
                  >
                    {latestPercentage}%
                  </Typography>
                  <Typography
                    sx={{ fontWeight: 650, color: COLORS.text, mt: 0.75 }}
                  >
                    {performanceCategory}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {formatMonth(latestReview.review_month)}
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ py: 7, textAlign: "center" }}>
                  <Typography variant="body2" color="text.secondary">
                    No performance data available for this period.
                  </Typography>
                </Box>
              )}

              <Divider sx={{ my: 2.25 }} />
              <Typography variant="caption" color="text.secondary">
                Performance bands: Below 60% — Needs improvement · 60–79% —
                Good · 80% and above — Excellent.
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 7 }}>
          <Card elevation={0} sx={cardSx}>
            <CardContent sx={{ p: 2.75 }}>
              <Typography sx={sectionTitleSx}>Monthly performance</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Average ratings across your three review criteria.
              </Typography>

              {monthlyPerformance.length > 0 ? (
                <Box sx={{ width: "100%", height: 285, mt: 2.5 }}>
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
                        tick={{ fontSize: 11, fill: COLORS.muted }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[0, 5]}
                        ticks={[0, 1, 2, 3, 4, 5]}
                        tick={{ fontSize: 11, fill: COLORS.muted }}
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
    </Box>
  );

  const renderReviews = () => (
    <Box>
      <ReviewFilters
        years={availableYears}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        onYearChange={setSelectedYear}
        onMonthChange={setSelectedMonth}
      />

      {filteredReviews.length === 0 ? (
        <Alert severity="info">
          No performance reviews have been submitted for this period.
        </Alert>
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {filteredReviews.map((review) => (
            <Card key={review.id} elevation={0} sx={cardSx}>
              <CardContent sx={{ p: { xs: 2, sm: 2.75 } }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 1,
                    mb: 2.25,
                  }}
                >
                  <Typography sx={sectionTitleSx}>
                    {formatMonth(review.review_month)}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: COLORS.teal,
                      backgroundColor: "#E9F7F5",
                      borderRadius: 5,
                      px: 1.25,
                      py: 0.5,
                      fontWeight: 650,
                    }}
                  >
                    Completed
                  </Typography>
                </Box>

                <Grid container spacing={1.5}>
                  {[
                    { label: "Output Quality", value: review.output_quality },
                    { label: "Attendance", value: review.attendance },
                    { label: "Teamwork", value: review.teamwork },
                  ].map((item) => (
                    <Grid key={item.label} size={{ xs: 12, sm: 4 }}>
                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 2,
                          backgroundColor: "#F6F8FB",
                          border: `1px solid ${COLORS.border}`,
                        }}
                      >
                        <Typography variant="body2" color="text.secondary">
                          {item.label}
                        </Typography>
                        <Typography
                          sx={{
                            mt: 0.5,
                            fontSize: "1.3rem",
                            fontWeight: 700,
                            color: COLORS.text,
                          }}
                        >
                          {item.value}
                          <Typography
                            component="span"
                            variant="body2"
                            color="text.secondary"
                          >
                            {" "}/ 5
                          </Typography>
                        </Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>

                <Box sx={{ mt: 2.5 }}>
                  <Typography
                    variant="body2"
                    sx={{ fontWeight: 700, color: COLORS.text, mb: 0.75 }}
                  >
                    Manager feedback
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ lineHeight: 1.75 }}
                  >
                    {review.comment}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          ))}
        </Box>
      )}
    </Box>
  );

  const renderInsights = () => (
    <Card elevation={0} sx={cardSx}>
      <CardContent sx={{ p: { xs: 3, md: 4 }, textAlign: "center" }}>
        <Box
          sx={{
            width: 58,
            height: 58,
            borderRadius: 3,
            mx: "auto",
            mb: 2,
            display: "grid",
            placeItems: "center",
            color: COLORS.blue,
            backgroundColor: "#EEF3FF",
          }}
        >
          <InsightsOutlinedIcon sx={{ fontSize: 29 }} />
        </Box>

        <Typography sx={{ ...sectionTitleSx, fontSize: "1.15rem" }}>
          AI performance insights
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 1, maxWidth: 560, mx: "auto", lineHeight: 1.8 }}
        >
          AI insights will use your actual review history to highlight strengths,
          identify improvement areas, and suggest practical next steps.
        </Typography>

        {reviews.length === 0 && (
          <Alert severity="info" sx={{ mt: 3, textAlign: "left" }}>
            At least one performance review is needed before insights can be
            generated.
          </Alert>
        )}
      </CardContent>
    </Card>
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
        <Box sx={{ px: 2.75, py: 3 }}>
          <Typography sx={{ fontSize: "1.2rem", fontWeight: 750, letterSpacing: 0.3 }}>
            CRYSTAL GROUP
          </Typography>
          <Typography
            sx={{
              mt: 0.5,
              fontSize: "0.68rem",
              letterSpacing: 1.4,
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
            px: 2.75,
            pt: 3,
            pb: 1,
            fontSize: "0.65rem",
            letterSpacing: 1.3,
            fontWeight: 700,
            color: "rgba(255,255,255,0.48)",
          }}
        >
          WORKSPACE
        </Typography>

        <List sx={{ px: 1.5 }}>
          {menuItems.map((item) => {
            const selected = activeSection === item.value;

            return (
              <ListItemButton
                key={item.value}
                selected={selected}
                onClick={() => handleSectionChange(item.value)}
                sx={{
                  minHeight: 46,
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
                    minWidth: 38,
                    color: selected ? "#91B2FF" : "rgba(255,255,255,0.58)",
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  slotProps={{
                    primary: { sx: { fontSize: 13.5, fontWeight: selected ? 700 : 500 } },
                  }}
                />
              </ListItemButton>
            );
          })}
        </List>

        <Box sx={{ flexGrow: 1 }} />

        <Divider sx={{ borderColor: "rgba(255,255,255,0.12)" }} />
        <List sx={{ px: 1.5, py: 1.5 }}>
          <ListItemButton
            onClick={handleLogout}
            sx={{
              borderRadius: 2,
              minHeight: 44,
              color: "rgba(255,255,255,0.72)",
              "&:hover": { backgroundColor: "rgba(255,255,255,0.07)" },
            }}
          >
            <ListItemIcon sx={{ minWidth: 38, color: "inherit" }}>
              <LogoutIcon />
            </ListItemIcon>
            <ListItemText
              primary="Logout"
              slotProps={{ primary: { sx: { fontSize: 13.5, fontWeight: 500 } } }}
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
          <Toolbar sx={{ minHeight: 68, justifyContent: "space-between" }}>
            <Box>
              <Typography sx={{ fontSize: "1.05rem", fontWeight: 700, color: COLORS.text }}>
                {menuItems.find((item) => item.value === activeSection)?.label}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Crystal Group / Employee Workspace
              </Typography>
            </Box>

            <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
              <Box sx={{ textAlign: "right" }}>
                <Typography variant="body2" sx={{ fontWeight: 650, color: COLORS.text }}>
                  {user?.full_name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Employee
                </Typography>
              </Box>
              <Avatar
                sx={{
                  width: 36,
                  height: 36,
                  fontSize: 14,
                  fontWeight: 700,
                  backgroundColor: COLORS.blue,
                }}
              >
                {user?.full_name?.charAt(0).toUpperCase()}
              </Avatar>
            </Box>
          </Toolbar>
        </AppBar>

        <Box sx={{ p: { xs: 2, md: 3.5 }, maxWidth: 1500, mx: "auto" }}>
          <Box sx={{ mb: 3 }}>
            <Typography
              sx={{
                fontSize: { xs: "1.25rem", md: "1.45rem" },
                fontWeight: 750,
                color: COLORS.text,
                letterSpacing: -0.3,
              }}
            >
              {activeSection === "dashboard"
                ? `Welcome back${user?.full_name ? `, ${user.full_name.split(" ")[0]}` : ""}`
                : menuItems.find((item) => item.value === activeSection)?.label}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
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
