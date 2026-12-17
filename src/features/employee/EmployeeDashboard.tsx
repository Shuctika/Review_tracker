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

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { getSession, clearSession } from "../auth/session";
import {
  getEmployeeReviews,
  type EmployeeReview,
} from "../auth/employeeService";

const DRAWER_WIDTH = 250;

type Section = "dashboard" | "reviews" | "insights";

const menuItems = [
  {
    label: "Dashboard",
    value: "dashboard" as Section,
    icon: <DashboardOutlinedIcon />,
  },
  { label: "My Reviews", value: "reviews" as Section, icon: <HistoryIcon /> },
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

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const user = getSession();

  const [activeSection, setActiveSection] = useState<Section>("dashboard");

  const [reviews, setReviews] = useState<EmployeeReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadReviews = async () => {
      if (!user) {
        navigate("/", { replace: true });
        return;
      }

      try {
        setLoading(true);
        setError("");

        const data = await getEmployeeReviews(user.id);
        setReviews(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load performance reviews.",
        );
      } finally {
        setLoading(false);
      }
    };

    loadReviews();
  }, [user?.id, navigate]);

  const latestReview = reviews[0];

  const overallPercentage = useMemo(() => {
    if (!reviews.length) return 0;

    const totalScore = reviews.reduce(
      (total, review) =>
        total + review.output_quality + review.attendance + review.teamwork,
      0,
    );

    return Math.round((totalScore / (reviews.length * 15)) * 100);
  }, [reviews]);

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
      ? "Poor"
      : latestPercentage < 80
        ? "Good"
        : "Excellent";

  const performanceColor =
    latestPercentage < 60
      ? "#DC2626"
      : latestPercentage < 80
        ? "#D97706"
        : "#16A34A";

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

    reviews.forEach((review) => {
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
  }, [reviews]);

  const handleLogout = () => {
    clearSession();
    navigate("/", { replace: true });
  };

  const renderDashboard = () => (
    <Box>
      {/* Summary cards */}
      <Grid container spacing={3}>
        {[
          {
            label: "Total Reviews",
            value: reviews.length,
            description: "Reviews received",
          },
          {
            label: "Latest Review Month",
            value: latestReview
              ? formatMonth(latestReview.review_month)
              : "N/A",
            description: "Most recent evaluation",
          },
          {
            label: "Overall Percentage",
            value: reviews.length ? `${overallPercentage}%` : "N/A",
            description: "Across all reviews",
          },
        ].map((stat) => (
          <Grid key={stat.label} size={{ xs: 12, sm: 6, lg: 4 }}>
            <Card
              elevation={0}
              sx={{
                height: "100%",
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 3,
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Typography color="text.secondary" variant="body2">
                  {stat.label}
                </Typography>

                <Typography
                  variant="h4"
                  sx={{ fontWeight: 700, mt: 1, mb: 0.5 }}
                >
                  {stat.value}
                </Typography>

                <Typography variant="caption" color="text.secondary">
                  {stat.description}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Performance gauge */}
      <Grid container spacing={3} sx={{ mt: 0.5 }}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card
            elevation={0}
            sx={{
              height: "100%",
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 3,
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Latest Month Performance
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Based on your latest review scores
              </Typography>

              {latestReview ? (
                <Box sx={{ mt: 3, textAlign: "center" }}>
                  <Box
                    component="svg"
                    viewBox="0 0 200 115"
                    sx={{ width: "100%", maxWidth: 280 }}
                  >
                    {/* Background arc */}
                    <path
                      d="M 20 100 A 80 80 0 0 1 180 100"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity={0.12}
                      strokeWidth="16"
                      strokeLinecap="round"
                    />

                    {/* Performance arc */}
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
                    variant="h3"
                    sx={{ fontWeight: 700, color: performanceColor, mt: -2 }}
                  >
                    {latestPercentage}%
                  </Typography>

                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 700, color: performanceColor }}
                  >
                    {performanceCategory}
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    {formatMonth(latestReview.review_month)}
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ py: 6, textAlign: "center" }}>
                  <Typography color="text.secondary">
                    No performance data available yet.
                  </Typography>
                </Box>
              )}

              <Divider sx={{ my: 2 }} />

              <Typography variant="caption" color="text.secondary">
                Performance bands: Poor (below 60%), Good (60–79%), Excellent
                (80–100%).
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Monthly bar chart */}
        <Grid size={{ xs: 12, md: 7 }}>
          <Card
            elevation={0}
            sx={{
              height: "100%",
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 3,
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Monthly Performance
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Your monthly ratings across all criteria
              </Typography>

              {monthlyPerformance.length > 0 ? (
                <Box sx={{ width: "100%", height: 300, mt: 3 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={monthlyPerformance}
                      margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="month" />
                      <YAxis domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} />
                      <Tooltip />
                      <Bar
                        dataKey="Output Quality"
                        fill="#2563EB"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="Attendance"
                        fill="#16A34A"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="Teamwork"
                        fill="#D97706"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              ) : (
                <Box sx={{ py: 8, textAlign: "center" }}>
                  <Typography color="text.secondary">
                    Monthly performance data will appear here after your first
                    review.
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );

  const renderReviews = () => (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
        My Reviews
      </Typography>

      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Your monthly performance history and manager feedback.
      </Typography>

      {reviews.length === 0 ? (
        <Alert severity="info">
          No performance reviews have been submitted yet.
        </Alert>
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {reviews.map((review) => (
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
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                  {formatMonth(review.review_month)}
                </Typography>

                <Grid container spacing={2}>
                  {[
                    {
                      label: "Output Quality",
                      value: review.output_quality,
                    },
                    { label: "Attendance", value: review.attendance },
                    { label: "Teamwork", value: review.teamwork },
                  ].map((item) => (
                    <Grid key={item.label} size={{ xs: 12, sm: 4 }}>
                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 2,
                          bgcolor: "action.hover",
                        }}
                      >
                        <Typography variant="body2" color="text.secondary">
                          {item.label}
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 700 }}>
                          {item.value}/5
                        </Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>

                <Typography sx={{ fontWeight: 600, mt: 3, mb: 1 }}>
                  Manager Feedback
                </Typography>

                <Typography color="text.secondary">{review.comment}</Typography>
              </CardContent>
            </Card>
          ))}
        </Box>
      )}
    </Box>
  );

  const renderInsights = () => (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
        AI Performance Insights
      </Typography>

      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Understand your strengths, improvement areas, and growth opportunities.
      </Typography>

      <Card
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
        }}
      >
        <CardContent sx={{ p: 4, textAlign: "center" }}>
          <InsightsOutlinedIcon
            sx={{ fontSize: 48, color: "primary.main", mb: 2 }}
          />

          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            AI Insights Coming Next
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 1 }}>
            AI will analyse your actual review history to identify strengths,
            improvement areas, performance trends, and suggested next steps.
          </Typography>

          {reviews.length === 0 && (
            <Alert severity="info" sx={{ mt: 3, textAlign: "left" }}>
              At least one performance review is needed before insights can be
              generated.
            </Alert>
          )}
        </CardContent>
      </Card>
    </Box>
  );

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: "background.default",
      }}
    >
      <Drawer
        variant="permanent"
        sx={{
          width: DRAWER_WIDTH,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: DRAWER_WIDTH,
            boxSizing: "border-box",
            borderRight: "1px solid",
            borderColor: "divider",
            bgcolor: "background.paper",
          },
        }}
      >
        <Box sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            Crystal Group
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Employee Portal
          </Typography>
        </Box>

        <Divider />

        <List sx={{ px: 2, py: 2 }}>
          {menuItems.map((item) => (
            <ListItemButton
              key={item.value}
              selected={activeSection === item.value}
              onClick={() => setActiveSection(item.value)}
              sx={{
                borderRadius: 2,
                mb: 0.5,
                "&.Mui-selected": {
                  bgcolor: "action.selected",
                  color: "primary.main",
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 40,
                  color:
                    activeSection === item.value
                      ? "primary.main"
                      : "text.secondary",
                }}
              >
                {item.icon}
              </ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
        </List>

        <Box sx={{ flexGrow: 1 }} />

        <Divider />

        <List sx={{ px: 2, py: 2 }}>
          <ListItemButton onClick={handleLogout} sx={{ borderRadius: 2 }}>
            <ListItemIcon sx={{ minWidth: 40 }}>
              <LogoutIcon />
            </ListItemIcon>
            <ListItemText primary="Logout" />
          </ListItemButton>
        </List>
      </Drawer>

      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <AppBar
          position="sticky"
          color="inherit"
          elevation={0}
          sx={{ borderBottom: "1px solid", borderColor: "divider" }}
        >
          <Toolbar sx={{ justifyContent: "space-between" }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {menuItems.find((item) => item.value === activeSection)?.label}
            </Typography>

            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Box sx={{ textAlign: "right" }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {user?.full_name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Employee
                </Typography>
              </Box>
              <Avatar sx={{ bgcolor: "primary.main" }}>
                {user?.full_name?.charAt(0).toUpperCase()}
              </Avatar>
            </Box>
          </Toolbar>
        </AppBar>

        <Box sx={{ p: { xs: 2, md: 4 } }}>
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
              <CircularProgress />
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

export default EmployeeDashboard;
