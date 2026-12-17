import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";

import { Box, Button, Container, Typography } from "@mui/material";

import LoginPage from "../features/auth/LoginPage";
import { getSession, clearSession } from "../features/auth/session";
import type { Employee } from "../features/auth/types";
import ManagerDashboard from "../features/manager/ManagerDashboard";
import EmployeeDashboard from "../features/employee/EmployeeDashboard";

const getDashboardPath = (user: Employee) =>
  user.role === "manager" ? "/manager" : "/employee";

const ProtectedRoute = ({
  role,
  children,
}: {
  role: Employee["role"];
  children: React.ReactNode;
}) => {
  const user = getSession();

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (user.role !== role) {
    return <Navigate to={getDashboardPath(user)} replace />;
  }

  return children;
};

const DashboardPlaceholder = ({ title }: { title: string }) => {
  const navigate = useNavigate();
  const user = getSession();

  const handleLogout = () => {
    clearSession();
    navigate("/", { replace: true });
  };

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 4,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>

          <Typography color="text.secondary">
            Welcome, {user?.full_name}
          </Typography>
        </Box>

        <Button variant="outlined" onClick={handleLogout}>
          Logout
        </Button>
      </Box>
    </Container>
  );
};

const AppRoutes = () => {
  const user = getSession();

  return (
    <Routes>
      <Route
        path="/"
        element={
          user ? (
            <Navigate to={getDashboardPath(user)} replace />
          ) : (
            <LoginPage />
          )
        }
      />

      <Route
        path="/manager"
        element={
          <ProtectedRoute role="manager">
            <ManagerDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/employee"
        element={
          <ProtectedRoute role="employee">
            <EmployeeDashboard/>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

const App = () => {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
};

export default App;
