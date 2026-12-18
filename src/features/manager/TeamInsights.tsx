
import { useEffect, useMemo, useState } from "react";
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

import type { Employee } from "../auth/types";
import { getReviewsForPeriod } from "../../services/reviewService";
import {
  generateTeamReport,
  getDashboardInsights,
  type ReportPeriod,
  type TeamReportRecord,
} from "../../services/insightService";

const MIN_REVIEWS_FOR_REPORT: Record<ReportPeriod, number> = {
  month: 1,
  year: 3,
};

interface TeamInsightsProps {
  employees: Employee[];
  refreshKey?: number;
  onGoToReviews?: (year: string, month: string) => void;
}

const TeamInsights = ({
  employees,
  refreshKey = 0,
  onGoToReviews,
}: TeamInsightsProps) => {
  const currentDate = new Date();

  const [period, setPeriod] = useState<ReportPeriod>("month");
  const [month, setMonth] = useState(
    `${currentDate.getFullYear()}-${String(
      currentDate.getMonth() + 1,
    ).padStart(2, "0")}-01`,
  );
  const [year, setYear] = useState(String(currentDate.getFullYear()));

  const [report, setReport] = useState<TeamReportRecord | null>(null);
  const [reviewCounts, setReviewCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [error, setError] = useState("");
  const [errorSeverity, setErrorSeverity] = useState<"error" | "warning">("error");
  const [cached, setCached] = useState(false);

  const selectedStart =
    period === "month" ? month : `${year}-01-01`;

  const selectedYear = selectedStart.slice(0, 4);
  const selectedMonth = period === "month" ? month.slice(5, 7) : "all";

  const periodLabel =
    period === "month"
      ? new Date(`${month}T00:00:00`).toLocaleDateString("en-IN", {
          month: "long",
          year: "numeric",
        })
      : year;

  // Load an existing report and period review counts whenever the period changes.
  useEffect(() => {
    let active = true;

    const loadSavedReport = async () => {
      try {
        setLoadingSaved(true);
        setError("");
        setErrorSeverity("error");
        setReport(null);
        setReviewCounts({});
        setCached(false);

        const [result, periodReviews] = await Promise.all([
          getDashboardInsights(period, selectedStart),
          getReviewsForPeriod(selectedYear, selectedMonth),
        ]);

        if (!active) return;

        const counts: Record<string, number> = {};
        periodReviews.forEach((review) => {
          counts[review.employee_id] = (counts[review.employee_id] ?? 0) + 1;
        });

        setReport(result.team_report);
        setReviewCounts(counts);
        setCached(Boolean(result.team_report));
      } catch (err) {
        if (!active) return;

        setErrorSeverity("error");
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
  }, [period, selectedStart, selectedYear, selectedMonth, refreshKey]);

  const minRequired = MIN_REVIEWS_FOR_REPORT[period];

  const pendingEmployees = useMemo(
    () =>
      employees.filter((employee) => (reviewCounts[employee.id] ?? 0) === 0),
    [employees, reviewCounts],
  );

  const insufficientReviewEmployees = useMemo(
    () =>
      period === "year"
        ? employees.filter((employee) => {
            const count = reviewCounts[employee.id] ?? 0;
            return count > 0 && count < minRequired;
          })
        : [],
    [employees, reviewCounts, period, minRequired],
  );

  const eligibleEmployeesCount = useMemo(
    () =>
      employees.filter(
        (employee) => (reviewCounts[employee.id] ?? 0) >= minRequired,
      ).length,
    [employees, reviewCounts, minRequired],
  );

  const hasPendingReviews = pendingEmployees.length > 0;
  const notEnoughEligible = eligibleEmployeesCount < 2;
  const canGenerateReport =
    employees.length >= 2 && !hasPendingReviews && !notEnoughEligible;

  const handleGenerate = async (force = false) => {
    if (hasPendingReviews || notEnoughEligible || employees.length < 2) {
      setErrorSeverity("warning");
      setError(
        hasPendingReviews
          ? `Cannot generate the team AI insight for ${periodLabel} yet because ${pendingEmployees.length} employee${pendingEmployees.length === 1 ? "" : "s"} still ${pendingEmployees.length === 1 ? "has a pending review" : "have pending reviews"}.`
          : `At least 2 employees with ${minRequired}+ review${minRequired === 1 ? "" : "s"} in ${periodLabel} are required to generate a team AI insight.`,
      );
      return;
    }

    try {
      setLoading(true);
      setError("");
      setErrorSeverity("error");

      const result = await generateTeamReport(
        period,
        selectedStart,
        force,
      );

      setReport(result.report);
      setCached(result.cached);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to generate the team report.";
      const isMissingReviewsError = /no reviews|at least 2 employees/i.test(
        message,
      );

      setErrorSeverity(isMissingReviewsError ? "warning" : "error");
      setError(message);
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
              disabled={loading || loadingSaved || !canGenerateReport}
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
                Checking reviews and existing report...
              </Typography>
            </Box>
          )}

          {!loadingSaved && (hasPendingReviews || notEnoughEligible) && (
            <Alert
              severity="warning"
              sx={{ mt: 2 }}
              action={
                onGoToReviews ? (
                  <Button
                    color="inherit"
                    size="small"
                    onClick={() => onGoToReviews(selectedYear, selectedMonth)}
                    sx={{ textTransform: "none", whiteSpace: "nowrap" }}
                  >
                    Go to Reviews
                  </Button>
                ) : undefined
              }
            >
              <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>
                {hasPendingReviews
                  ? `Cannot generate team AI insight for ${periodLabel} yet`
                  : `Not enough reviews to generate team AI insight for ${periodLabel}`}
              </Typography>

              <Typography sx={{ mt: 0.5, fontSize: 12 }}>
                {hasPendingReviews
                  ? `${pendingEmployees.length} employee${pendingEmployees.length === 1 ? "" : "s"} still ${pendingEmployees.length === 1 ? "has a pending review" : "have pending reviews"} for ${periodLabel}. Submit all pending reviews to generate the team AI insight.`
                  : `At least 2 employees need ${minRequired}+ review${minRequired === 1 ? "" : "s"} in ${periodLabel} before a team AI insight can be generated.`}
              </Typography>

              {insufficientReviewEmployees.length > 0 && (
                <Typography sx={{ mt: 0.75, fontSize: 11.5 }}>
                  Also, {insufficientReviewEmployees.length} employee
                  {insufficientReviewEmployees.length === 1 ? "" : "s"}{" "}
                  {insufficientReviewEmployees.length === 1 ? "has" : "have"}{" "}
                  fewer than {minRequired} reviews in {year}.
                </Typography>
              )}
            </Alert>
          )}

          {error && (
            <Alert severity={errorSeverity} sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}

          {!loadingSaved &&
            !loading &&
            !report &&
            !error &&
            canGenerateReport && (
              <Alert severity="info" sx={{ mt: 2 }}>
                No saved report exists for this period. Generate a report to
                view team insights.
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
                disabled={loading || loadingSaved || !canGenerateReport}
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
