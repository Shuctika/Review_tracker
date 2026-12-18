import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";

import { validateUser } from "./auth";
import { getEmployees } from "../employee/employeeService";
import { saveSession } from "./session";

const LoginPage = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    if (!validateUser(email, password)) {
      setError("Invalid email or password.");
      return;
    }

    try {
      setLoading(true);

      const employees = await getEmployees();

      const employee = employees.find(
        (item) =>
          item.email.toLowerCase() === email.trim().toLowerCase()
      );

      if (!employee) {
        setError("Employee record not found.");
        return;
      }

      saveSession(employee);

      navigate(
        employee.role === "manager" ? "/manager" : "/employee",
        { replace: true, state: { user: employee } }
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 10 }}>
      <Paper
        elevation={0}
        sx={{
          p: 4,
          borderRadius: 3,
          border: "1px solid",
          borderColor: "divider",
        }}
      >
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
          Crystal Group
        </Typography>

        <Typography color="text.secondary" sx={{ mb: 4 }}>
          Employee Performance Tracker
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <TextField
            label="Email"
            type="email"
            fullWidth
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <TextField
            label="Password"
            type="password"
            fullWidth
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Button
            variant="contained"
            size="large"
            fullWidth
            disabled={loading}
            onClick={handleLogin}
          >
            {loading ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              "Login"
            )}
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default LoginPage;