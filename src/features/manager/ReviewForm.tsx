
import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Rating,
  TextField,
  Typography,
} from "@mui/material";

import type { Employee } from "../auth/types";
import { createReview } from "../../services/reviewService";

interface ReviewFormProps {
  employee: Employee;
  managerId: string;
  reviewMonth: string;
  onSuccess: () => void;
  onCancel: () => void;
}

const ReviewForm = ({
  employee,
  managerId,
  reviewMonth,
  onSuccess,
  onCancel,
}: ReviewFormProps) => {
  const [outputQuality, setOutputQuality] = useState<number | null>(0);
  const [attendance, setAttendance] = useState<number | null>(0);
  const [teamwork, setTeamwork] = useState<number | null>(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const monthLabel = new Date(`${reviewMonth}T00:00:00`).toLocaleDateString(
    "en-IN",
    {
      month: "long",
      year: "numeric",
    }
  );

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

    if (!comment.trim()) {
      setError("Please add manager feedback.");
      return;
    }

    if (!outputQuality || !attendance || !teamwork) {
      setError("Please provide all three performance scores.");
      return;
    }

    try {
      setLoading(true);

      await createReview({
        employeeId: employee.id,
        managerId,
        reviewMonth,
        outputQuality,
        attendance,
        teamwork,
        comment: comment.trim(),
      });

      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to submit review."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 2 }}>
        <Typography sx={{ fontSize: 15, fontWeight: 700 }}>
          Monthly Performance Review
        </Typography>

        <Typography sx={{ mt: 0.25, fontSize: 11.5, color: "text.secondary" }}>
          Evaluate {employee.full_name} for {monthLabel}.
        </Typography>
      </Box>

      <Box
        sx={{
          p: 1.5,
          mb: 2,
          borderRadius: 2,
          backgroundColor: "action.hover",
        }}
      >
        <Typography sx={{ fontSize: 12.5, fontWeight: 650 }}>
          {employee.full_name}
        </Typography>
        <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
          {employee.email}
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2, fontSize: 12 }}>
          {error}
        </Alert>
      )}

      <Typography sx={{ fontSize: 13, fontWeight: 700, mb: 1.25 }}>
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
            gap: 1,
            p: 1.5,
            mb: 1,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2,
          }}
        >
          <Box>
            <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>
              {score.label}
            </Typography>
            <Typography sx={{ fontSize: 10.5, color: "text.secondary" }}>
              {score.description}
            </Typography>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
            <Rating
              size="small"
              value={score.value}
              precision={1}
              onChange={(_, value) => score.setValue(value)}
            />
            <Typography
              sx={{ fontSize: 11.5, fontWeight: 700, minWidth: 25 }}
            >
              {score.value || 0}/5
            </Typography>
          </Box>
        </Box>
      ))}

      <TextField
        label="Manager Feedback"
        placeholder="Share observations, achievements and areas for improvement..."
        multiline
        minRows={3}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        fullWidth
        size="small"
        sx={{ mt: 1 }}
      />

      <Box
        sx={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 1,
          mt: 2,
        }}
      >
        <Button
          size="small"
          color="inherit"
          onClick={onCancel}
          disabled={loading}
          sx={{ textTransform: "none", fontSize: 12 }}
        >
          Cancel
        </Button>

        <Button
          variant="contained"
          size="small"
          onClick={handleSubmit}
          disabled={loading}
          sx={{ px: 2.5, textTransform: "none", fontSize: 12 }}
        >
          {loading ? "Submitting..." : "Submit Review"}
        </Button>
      </Box>
    </Box>
  );
};

export default ReviewForm;
