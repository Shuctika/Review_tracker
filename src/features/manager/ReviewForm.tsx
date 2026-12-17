
import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Paper,
  Rating,
  TextField,
  Typography,
} from "@mui/material";

import type { Employee } from "../auth/types";
import { createReview } from "./reviewService";

interface ReviewFormProps {
  employees: Employee[];
  reviewedEmployeeIds: string[];
  managerId: string;
  onSuccess: () => void;
}

const ReviewForm = ({
  employees,
  reviewedEmployeeIds,
  managerId,
  onSuccess,
}: ReviewFormProps) => {
  const [employeeId, setEmployeeId] = useState("");
  const [outputQuality, setOutputQuality] = useState<number | null>(0);
  const [attendance, setAttendance] = useState<number | null>(0);
  const [teamwork, setTeamwork] = useState<number | null>(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const pendingEmployees = employees.filter(
    (employee) => !reviewedEmployeeIds.includes(employee.id)
  );

  const now = new Date();
  const reviewMonth = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-01`;

  const monthLabel = now.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const scores = [
    {
      label: "Output Quality",
      description: "Quality and accuracy of work delivered.",
      value: outputQuality,
      setValue: setOutputQuality,
    },
    {
      label: "Attendance",
      description: "Punctuality and attendance consistency.",
      value: attendance,
      setValue: setAttendance,
    },
    {
      label: "Teamwork",
      description: "Collaboration and contribution to the team.",
      value: teamwork,
      setValue: setTeamwork,
    },
  ];

  const handleSubmit = async () => {
    setError("");

    if (!employeeId || !comment.trim()) {
      setError("Please select an employee and add feedback.");
      return;
    }

    if (!outputQuality || !attendance || !teamwork) {
      setError("Please provide all three performance scores.");
      return;
    }

    try {
      setLoading(true);

      await createReview({
        employeeId,
        managerId,
        reviewMonth,
        outputQuality,
        attendance,
        teamwork,
        comment: comment.trim(),
      });

      setEmployeeId("");
      setOutputQuality(0);
      setAttendance(0);
      setTeamwork(0);
      setComment("");

      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit review."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 3 },
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 3,
      }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Monthly Performance Review
          </Typography>
          <Typography color="text.secondary" variant="body2" sx={{ mt: 0.5 }}>
            Evaluate employee performance for {monthLabel}.
          </Typography>
        </Box>

        <Box
          sx={{
            px: 2,
            py: 1,
            bgcolor: "action.hover",
            borderRadius: 2,
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {pendingEmployees.length} Pending
          </Typography>
        </Box>
      </Box>

      {pendingEmployees.length === 0 ? (
        <Alert severity="success">
          All employees have completed their performance reviews for{" "}
          {monthLabel}. You can submit new reviews next month.
        </Alert>
      ) : (
        <>
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <TextField
              select
              label="Select Employee"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              fullWidth
              helperText="Only employees awaiting their monthly review are shown."
            >
              {pendingEmployees.map((employee) => (
                <MenuItem key={employee.id} value={employee.id}>
                  {employee.full_name}
                </MenuItem>
              ))}
            </TextField>

            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                Performance Assessment
              </Typography>

              {scores.map((score) => (
                <Box
                  key={score.label}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 2,
                    p: 2,
                    mb: 1.5,
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 2,
                  }}
                >
                  <Box>
                    <Typography sx={{ fontWeight: 600 }}>
                      {score.label}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {score.description}
                    </Typography>
                  </Box>

                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Rating
                      value={score.value}
                      precision={1}
                      onChange={(_, value) => score.setValue(value)}
                    />
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 700, minWidth: 32 }}
                    >
                      {score.value || 0}/5
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>

            <TextField
              label="Manager Feedback"
              placeholder="Share observations, achievements and areas for improvement..."
              multiline
              minRows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              fullWidth
            />

            <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
              <Button
                variant="contained"
                size="large"
                onClick={handleSubmit}
                disabled={loading}
                sx={{ px: 4 }}
              >
                {loading ? "Submitting..." : "Submit Monthly Review"}
              </Button>
            </Box>
          </Box>
        </>
      )}
    </Paper>
  );
};

export default ReviewForm;
