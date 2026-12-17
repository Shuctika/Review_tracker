import { useCallback, useEffect, useState } from "react";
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
  Paper,
  Tab,
  Tabs,
  Toolbar,
  Typography,
} from "@mui/material";

import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Sector,
} from "recharts";

import { getSession, clearSession } from "../auth/session";
import {
  getManagerDashboardData,
  getMonthlyPerformanceTrends,
} from "./managerService";

import ReviewForm from "./ReviewForm";
import ReviewList from "./ReviewList";

const drawerWidth = 250;

const chartColors = {
  completed: "#16A34A",
  pending: "#D97706",
  outputQuality: "#2563EB",
  attendance: "#0D9488",
  teamwork: "#9333EA",
};

const menuItems = [
  { label: "Overview", icon: <DashboardOutlinedIcon /> },
  { label: "Monthly Reviews", icon: <RateReviewOutlinedIcon /> },
  { label: "Employees", icon: <GroupsOutlinedIcon /> },
  { label: "AI Insights", icon: <AutoAwesomeOutlinedIcon /> },
];

const ManagerDashboard = () => {
  const navigate = useNavigate();
  const user = getSession();

  const [activePage, setActivePage] = useState("Overview");

  const [dashboard, setDashboard] = useState<Awaited<
    ReturnType<typeof getManagerDashboardData>
  > | null>(null);

  const [monthlyTrends, setMonthlyTrends] = useState<
    Awaited<ReturnType<typeof getMonthlyPerformanceTrends>>
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [reviewTab, setReviewTab] = useState(0);

  const loadDashboard = useCallback(async () => {
    try {
      setError("");

      const [dashboardData, trendData] = await Promise.all([
        getManagerDashboardData(),
        getMonthlyPerformanceTrends(),
      ]);

      setDashboard(dashboardData);
      setMonthlyTrends(trendData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load dashboard.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLogout = () => {
    clearSession();
    navigate("/", { replace: true });
  };

  const handleReviewSuccess = () => {
    setRefreshKey((prev) => prev + 1);
    loadDashboard();
  };

  // Dashboard statistics
  const statistics = dashboard
    ? [
        {
          label: "Total Employees",
          value: dashboard.totalEmployees,
          color: "#2563EB",
        },
        {
          label: "Reviews Completed",
          value: dashboard.completedReviews,
          color: "#16A34A",
        },
        {
          label: "Pending Reviews",
          value: dashboard.pendingReviews,
          color: "#D97706",
        },
      ]
    : [];

  // Pie chart data
  const reviewChartData = [
    {
      name: "Completed",
      value: dashboard?.completedReviews ?? 0,
    },
    {
      name: "Pending",
      value: dashboard?.pendingReviews ?? 0,
    },
  ];

  const pieColors = [chartColors.completed, chartColors.pending];

  // Overview page
  const renderOverview = () => (
    <Box>
      {/* KPI Cards */}
      <Grid container spacing={2.5}>
        {statistics.map((stat) => (
          <Grid key={stat.label} size={{ xs: 12, sm: 4 }}>
            <Card
              elevation={0}
              sx={{
                height: "100%",
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 3,
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Typography variant="body2" color="text.secondary">
                  {stat.label}
                </Typography>

                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 700,
                    mt: 1,
                    color: stat.color,
                  }}
                >
                  {stat.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Charts */}
      <Grid container spacing={3} sx={{ mt: 0.5 }}>
        {/* Review Completion Pie Chart */}
        <Grid size={{ xs: 12, md: 6 }}>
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
                Review Completion
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Current month's review status
              </Typography>

              {dashboard!.totalEmployees === 0 ? (
                <Box
                  sx={{
                    height: 300,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Typography color="text.secondary">
                    No employees available.
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ width: "100%", height: 300, mt: 2 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={reviewChartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="45%"
                        innerRadius={65}
                        outerRadius={95}
                        paddingAngle={3}
                        label={({ name, percent }) =>
                          `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
                        }
                        shape={(props) => (
                          <Sector
                            {...props}
                            fill={
                              props.payload.name === "Completed"
                                ? "#16A34A"
                                : "#F59E0B"
                            }
                          />
                        )}
                      />

                      <Tooltip />
                      <Legend
                        content={() => (
                          <Box
                            sx={{
                              display: "flex",
                              justifyContent: "center",
                              gap: 3,
                              mt: 2,
                            }}
                          >
                            {reviewChartData.map((item) => (
                              <Box
                                key={item.name}
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 1,
                                }}
                              >
                                <Box
                                  sx={{
                                    width: 10,
                                    height: 10,
                                    borderRadius: "50%",
                                    bgcolor:
                                      item.name === "Completed"
                                        ? "#16A34A"
                                        : "#F59E0B",
                                  }}
                                />
                                <Typography variant="body2">
                                  {item.name}
                                </Typography>
                              </Box>
                            ))}
                          </Box>
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Monthly Performance Bar Chart */}
        <Grid size={{ xs: 12, md: 6 }}>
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
                Performance Trends
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Monthly average scores · Last 6 months
              </Typography>

              {monthlyTrends.length === 0 ? (
                <Box
                  sx={{
                    height: 300,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                  }}
                >
                  <Typography color="text.secondary">
                    No historical review data available yet.
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ width: "100%", height: 300, mt: 2 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={monthlyTrends}
                      margin={{
                        top: 10,
                        right: 5,
                        left: -20,
                        bottom: 5,
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />

                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />

                      <YAxis
                        domain={[0, 5]}
                        ticks={[0, 1, 2, 3, 4, 5]}
                        tick={{ fontSize: 12 }}
                      />

                      <Tooltip />
                      <Legend />

                      <Bar
                        dataKey="outputQuality"
                        name="Output Quality"
                        fill={chartColors.outputQuality}
                        radius={[4, 4, 0, 0]}
                      />

                      <Bar
                        dataKey="attendance"
                        name="Attendance"
                        fill={chartColors.attendance}
                        radius={[4, 4, 0, 0]}
                      />

                      <Bar
                        dataKey="teamwork"
                        name="Teamwork"
                        fill={chartColors.teamwork}
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Employee Performance */}
      <Card
        elevation={0}
        sx={{
          mt: 3,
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
              alignItems: "center",
              mb: 2,
              gap: 2,
            }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Employee Performance
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Monthly review completion status
              </Typography>
            </Box>

            <Button
              onClick={() => setActivePage("Monthly Reviews")}
              variant="outlined"
              size="small"
            >
              Submit Review
            </Button>
          </Box>

          <Divider sx={{ mb: 1 }} />

          {dashboard!.employees.map((employee) => {
            const reviewed = dashboard!.completedEmployeeIds.has(employee.id);

            return (
              <Box
                key={employee.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  py: 2,
                  borderBottom: "1px solid",
                  borderColor: "divider",
                  gap: 2,
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 2,
                    minWidth: 0,
                  }}
                >
                  <Avatar
                    sx={{
                      bgcolor: "primary.light",
                      color: "primary.dark",
                    }}
                  >
                    {employee.full_name.charAt(0)}
                  </Avatar>

                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 600 }}>
                      {employee.full_name}
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      {employee.email}
                    </Typography>
                  </Box>
                </Box>

                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 600,
                    color: reviewed ? "success.main" : "warning.main",
                  }}
                >
                  {reviewed ? "Reviewed" : "Pending"}
                </Typography>
              </Box>
            );
          })}
        </CardContent>
      </Card>
    </Box>
  );

  // Other dashboard sections
  const renderContent = () => {
    if (!dashboard) return null;

    switch (activePage) {
      case "Monthly Reviews":
        return (
          <Box>
            <Paper
              elevation={0}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 3,
                mb: 3,
              }}
            >
              <Tabs
                value={reviewTab}
                onChange={(_, value) => setReviewTab(value)}
                sx={{
                  px: 2,
                  "& .MuiTab-root": {
                    textTransform: "none",
                    fontWeight: 600,
                    minHeight: 56,
                  },
                }}
              >
                <Tab label="Submit Review" />
                <Tab label="Review History" />
              </Tabs>
            </Paper>

            {reviewTab === 0 && (
              <ReviewForm
                employees={dashboard.employees}
                reviewedEmployeeIds={[...dashboard.completedEmployeeIds]}
                managerId={user!.id}
                onSuccess={handleReviewSuccess}
              />
            )}

            {reviewTab === 1 && (
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
                  Review History
                </Typography>

                <Typography
                  color="text.secondary"
                  variant="body2"
                  sx={{ mb: 3 }}
                >
                  View submitted employee performance reviews.
                </Typography>

                <ReviewList
                  employees={dashboard.employees}
                  refreshKey={refreshKey}
                />
              </Box>
            )}
          </Box>
        );

      case "Employees":
        return (
          <Card
            elevation={0}
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 3,
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
                Employee Directory
              </Typography>

              {dashboard.employees.map((employee) => (
                <Box
                  key={employee.id}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 2,
                    py: 2,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Avatar>{employee.full_name.charAt(0)}</Avatar>

                  <Box>
                    <Typography sx={{ fontWeight: 600 }}>
                      {employee.full_name}
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      {employee.email}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </CardContent>
          </Card>
        );

      case "AI Insights":
        return (
          <Card
            elevation={0}
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 3,
            }}
          >
            <CardContent sx={{ p: 4 }}>
              <AutoAwesomeOutlinedIcon
                color="primary"
                sx={{ fontSize: 36, mb: 2 }}
              />

              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                AI Performance Insights
              </Typography>

              <Typography color="text.secondary" sx={{ mt: 1 }}>
                AI-powered employee performance analysis will appear here once
                we integrate Gemini.
              </Typography>
            </CardContent>
          </Card>
        );

      default:
        return renderOverview();
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          mt: 10,
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: "#F7F8FC",
      }}
    >
      {/* Sidebar */}
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            boxSizing: "border-box",
            borderRight: "1px solid",
            borderColor: "divider",
            bgcolor: "#FFFFFF",
          },
        }}
      >
        <Box sx={{ px: 3, py: 3 }}>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 800,
              color: "primary.main",
            }}
          >
            CRYSTAL
          </Typography>

          <Typography variant="caption" color="text.secondary">
            PERFORMANCE TRACKER
          </Typography>
        </Box>

        <Divider />

        <Typography
          variant="overline"
          sx={{
            px: 3,
            pt: 3,
            color: "text.secondary",
          }}
        >
          WORKSPACE
        </Typography>

        <List sx={{ px: 1.5, mt: 1 }}>
          {menuItems.map((item) => (
            <ListItemButton
              key={item.label}
              selected={activePage === item.label}
              onClick={() => setActivePage(item.label)}
              sx={{
                borderRadius: 2,
                mb: 0.5,
                py: 1.2,
                "&.Mui-selected": {
                  bgcolor: "primary.main",
                  color: "#FFFFFF",
                  "&:hover": {
                    bgcolor: "primary.dark",
                  },
                  "& .MuiListItemIcon-root": {
                    color: "#FFFFFF",
                  },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>

              <ListItemText
                primary={item.label}
                slotProps={{
                  primary: {
                    sx: {
                      fontSize: 14,
                      fontWeight: 600,
                    },
                  },
                }}
              />
            </ListItemButton>
          ))}
        </List>

        <Box sx={{ flexGrow: 1 }} />

        <Divider />

        <Box sx={{ p: 2 }}>
          <Button
            fullWidth
            color="inherit"
            startIcon={<LogoutOutlinedIcon />}
            onClick={handleLogout}
            sx={{
              justifyContent: "flex-start",
              py: 1.2,
            }}
          >
            Logout
          </Button>
        </Box>
      </Drawer>

      {/* Main Content */}
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <AppBar
          position="static"
          elevation={0}
          color="inherit"
          sx={{
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          <Toolbar
            sx={{
              justifyContent: "space-between",
              minHeight: 72,
            }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {activePage}
              </Typography>

              <Typography variant="caption" color="text.secondary">
                Crystal Group / Manager Workspace
              </Typography>
            </Box>

            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
              }}
            >
              <Box sx={{ textAlign: "right" }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {user?.full_name}
                </Typography>

                <Typography variant="caption" color="text.secondary">
                  Manager
                </Typography>
              </Box>

              <Avatar sx={{ bgcolor: "primary.main" }}>
                {user?.full_name.charAt(0)}
              </Avatar>
            </Box>
          </Toolbar>
        </AppBar>

        <Box
          sx={{
            p: { xs: 2, md: 4 },
            maxWidth: 1500,
            mx: "auto",
          }}
        >
          <Box sx={{ mb: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {activePage === "Overview" ? "Welcome back!" : activePage}
            </Typography>

            <Typography color="text.secondary" variant="body2" sx={{ mt: 0.5 }}>
              Manage your team's performance and monthly evaluations.
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {renderContent()}
        </Box>
      </Box>
    </Box>
  );
};

export default ManagerDashboard;
