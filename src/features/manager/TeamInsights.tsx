
import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";

import {
  generateTeamReport,
  getDashboardInsights,
  type ReportPeriod,
  type TeamReportRecord,
} from "../../services/insightService";

const TeamInsights = () => {
  const currentDate = new Date();

  const [period, setPeriod] = useState<ReportPeriod>("month");
  const [month, setMonth] = useState(
    `${currentDate.getFullYear()}-${String(
      currentDate.getMonth() + 1,
    ).padStart(2, "0")}-01`,
  );
  const [year, setYear] = useState(String(currentDate.getFullYear()));

  const [report, setReport] = useState<TeamReportRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [error, setError] = useState("");
  const [cached, setCached] = useState(false);

  const selectedStart =
    period === "month" ? month : `${year}-01-01`;

  // Load an existing report whenever the selected period changes.
  useEffect(() => {
    let active = true;

    const loadSavedReport = async () => {
      try {
        setLoadingSaved(true);
        setError("");
        setReport(null);
        setCached(false);

        const result = await getDashboardInsights(
          period,
          selectedStart,
        );

        if (!active) return;

        setReport(result.team_report);
        setCached(Boolean(result.team_report));
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load the saved team report.",
        );
      } finally {
        if (active) setLoadingSaved(false);
      }
    };

    loadSavedReport();

    return () => {
      active = false;
    };
  }, [period, selectedStart]);

  const handleGenerate = async (force = false) => {
    try {
      setLoading(true);
      setError("");

      const result = await generateTeamReport(
        period,
        selectedStart,
        force,
      );

      setReport(result.report);
      setCached(result.cached);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate the team report.",
      );
    } finally {
      setLoading(false);
    }
  };

  const team = report?.report;

  return (
    <Box>
      <Card
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2.5,
        }}
      >
        <CardContent sx={{ p: 2.5 }}>
          <Typography sx={{ fontSize: 15, fontWeight: 700 }}>
            Team Performance Insights
          </Typography>

          <Typography
            sx={{
              mt: 0.5,
              mb: 2,
              fontSize: 12,
              color: "text.secondary",
            }}
          >
            Analyse team performance, identify top performers and discover
            areas requiring support.
          </Typography>

          <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
            <TextField
              select
              size="small"
              label="Report Type"
              value={period}
              onChange={(event) =>
                setPeriod(event.target.value as ReportPeriod)
              }
              sx={{ minWidth: 150 }}
              disabled={loading || loadingSaved}
            >
              <MenuItem value="month">Monthly</MenuItem>
              <MenuItem value="year">Yearly</MenuItem>
            </TextField>

            {period === "month" ? (
              <TextField
                size="small"
                type="month"
                label="Review Month"
                value={month.slice(0, 7)}
                onChange={(event) => {
                  if (event.target.value) {
                    setMonth(`${event.target.value}-01`);
                  }
                }}
                slotProps={{ inputLabel: { shrink: true } }}
                disabled={loading || loadingSaved}
              />
            ) : (
              <TextField
                select
                size="small"
                label="Year"
                value={year}
                onChange={(event) => setYear(event.target.value)}
                sx={{ minWidth: 120 }}
                disabled={loading || loadingSaved}
              >
                {Array.from(
                  { length: 5 },
                  (_, index) => currentDate.getFullYear() - index,
                ).map((item) => (
                  <MenuItem key={item} value={String(item)}>
                    {item}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <Button
              variant="contained"
              startIcon={
                loading ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <AutoAwesomeOutlinedIcon />
                )
              }
              disabled={loading || loadingSaved}
              onClick={() => handleGenerate()}
              sx={{ textTransform: "none" }}
            >
              {loading
                ? "Generating..."
                : report
                  ? "Load Report"
                  : "Generate Report"}
            </Button>
          </Box>

          {loadingSaved && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 2 }}>
              <CircularProgress size={15} />
              <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
                Checking for an existing report...
              </Typography>
            </Box>
          )}

          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}

          {!loadingSaved && !loading && !report && !error && (
            <Alert severity="info" sx={{ mt: 2 }}>
              No saved report exists for this period. Generate a report to view
              team insights.
            </Alert>
          )}
        </CardContent>
      </Card>

      {report && team && (
        <Card
          elevation={0}
          sx={{
            mt: 2,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2.5,
          }}
        >
          <CardContent sx={{ p: 2.5 }}>
            {cached && (
              <Alert severity="info" sx={{ mb: 2 }}>
                Showing the previously generated report.
              </Alert>
            )}

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 1,
              }}
            >
              <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
                Team Performance Summary
              </Typography>

              <Button
                size="small"
                variant="outlined"
                disabled={loading || loadingSaved}
                onClick={() => handleGenerate(true)}
                sx={{ textTransform: "none" }}
              >
                {loading ? "Regenerating..." : "Regenerate"}
              </Button>
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "repeat(2, 1fr)",
                  sm: "repeat(3, 1fr)",
                },
                gap: 1.5,
                mt: 2,
              }}
            >
              {[
                {
                  label: "Team Average",
                  value: `${team.team_average.toFixed(1)}/5`,
                },
                {
                  label: "Employees Ranked",
                  value: team.employees_ranked,
                },
                {
                  label: "Total Reviews",
                  value: report.review_count,
                },
              ].map((item) => (
                <Box
                  key={item.label}
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: "action.hover",
                  }}
                >
                  <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
                    {item.label}
                  </Typography>
                  <Typography sx={{ mt: 0.5, fontSize: 21, fontWeight: 700 }}>
                    {item.value}
                  </Typography>
                </Box>
              ))}
            </Box>

            <Typography sx={{ mt: 2.5, fontSize: 13, fontWeight: 700 }}>
              Team Summary
            </Typography>

            <Typography
              sx={{
                mt: 0.75,
                fontSize: 12.5,
                lineHeight: 1.7,
                color: "text.secondary",
              }}
            >
              {team.team_summary}
            </Typography>

            <Divider sx={{ my: 2.5 }} />

            <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
              Top Performers
            </Typography>

            {team.top_performers.length === 0 ? (
              <Typography sx={{ mt: 1, fontSize: 12, color: "text.secondary" }}>
                No top performers available for this period.
              </Typography>
            ) : (
              team.top_performers.map((person, index) => (
                <Box key={person.employee_id} sx={{ mt: 1.5 }}>
                  <Typography sx={{ fontSize: 13, fontWeight: 650 }}>
                    {index + 1}. {person.name} — {person.average.toFixed(1)}/5
                  </Typography>
                  <Typography sx={{ mt: 0.5, fontSize: 12 }}>
                    {person.reason}
                  </Typography>
                  <Typography
                    sx={{ mt: 0.5, fontSize: 12, color: "text.secondary" }}
                  >
                    Recognition: {person.how_to_recognise}
                  </Typography>
                </Box>
              ))
            )}

            <Divider sx={{ my: 2.5 }} />

            <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
              Employees Needing Support
            </Typography>

            {team.needs_support.length === 0 ? (
              <Typography sx={{ mt: 1, fontSize: 12, color: "text.secondary" }}>
                No employees requiring additional support were identified.
              </Typography>
            ) : (
              team.needs_support.map((person) => (
                <Box key={person.employee_id} sx={{ mt: 1.5 }}>
                  <Typography sx={{ fontSize: 13, fontWeight: 650 }}>
                    {person.name} — {person.average.toFixed(1)}/5
                  </Typography>

                  <Typography sx={{ mt: 0.5, fontSize: 12 }}>
                    Focus areas: {person.focus_areas.join(", ")}
                  </Typography>

                  <Typography
                    sx={{ mt: 0.5, fontSize: 12, color: "text.secondary" }}
                  >
                    Suggested support: {person.suggested_support}
                  </Typography>

                  {person.below_target && (
                    <Typography sx={{ mt: 0.5, fontSize: 11, color: "error.main" }}>
                      Below performance target
                    </Typography>
                  )}
                </Box>
              ))
            )}

            <Divider sx={{ my: 2.5 }} />

            <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
              Team-wide Focus Areas
            </Typography>

            {team.team_wide_focus.map((item, index) => (
              <Typography key={index} sx={{ mt: 0.75, fontSize: 12.5 }}>
                • {item}
              </Typography>
            ))}

            {team.excluded_for_few_reviews > 0 && (
              <Typography sx={{ mt: 2, fontSize: 11, color: "text.secondary" }}>
                {team.excluded_for_few_reviews} employees were excluded because
                they had too few reviews.
              </Typography>
            )}
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default TeamInsights;
