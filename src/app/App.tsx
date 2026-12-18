import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";


import LoginPage from "../features/auth/LoginPage";
import { getSession} from "../features/auth/session";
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
            <EmployeeDashboard />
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
