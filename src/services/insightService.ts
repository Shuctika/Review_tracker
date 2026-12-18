import { supabase } from "../lib/supabase/client";

export interface InsightFacts {
  status: InsightStatus;
  trend: "first_review" | "improving" | "stable" | "declining";
  latest_avg: number;
  previous_avg: number | null;
  change: number | null;
  decline_streak: number;
  weakest_dimension: {
    name: string;
    score: number;
  };
  strongest_dimension: {
    name: string;
    score: number;
  };
  low_scores: string[];
  months_of_data: number;
  history: {
    month: string;
    average: number;
    output_quality: number;
    attendance: number;
    teamwork: number;
  }[];
}

export type InsightStatus =
  | "needs_attention"
  | "on_track"
  | "top_performer";

export interface AreaToWorkOn {
  area: string;
  detail: string;
  suggested_action: string;
}

export interface RankedPerson {
  employee_id: string;
  name: string;
  average: number;
  output_quality: number;
  attendance: number;
  teamwork: number;
  reviews: number;
  change: number | null;
}

export interface TopPerformer extends RankedPerson {
  reason: string;
  how_to_recognise: string;
}

export interface NeedsSupport extends RankedPerson {
  focus_areas: string[];
  suggested_support: string;
  below_target: boolean;
}

export interface TeamReportContent {
  period: "month" | "year";
  period_start: string;
  employees_ranked: number;
  excluded_for_few_reviews: number;
  team_average: number;
  team_summary: string;
  team_wide_focus: string[];
  top_performers: TopPerformer[];
  needs_support: NeedsSupport[];
}

export interface TeamReportRecord {
  id: string;
  period_type: "month" | "year";
  period_start: string;
  review_count: number;
  report: TeamReportContent;
  model: string | null;
  created_at: string;
}

export interface InsightContent {
  headline: string;
  summary: string;
  strengths: string[];
  concerns: string[];
  areas_to_work_on: AreaToWorkOn[];
  talking_points: string[];
  employee_summary: string;
}

export interface InsightRecord {
  id: string;
  employee_id: string;
  insight_month: string;
  status: InsightStatus;
  facts: InsightFacts;
  insight: InsightContent;
  model: string | null;
  created_at: string;
  shared_with_employee: boolean;
  shared_at: string | null;
  employee_seen_at: string | null;
}

const INSIGHTS_CACHE_TTL_MS = 60_000;

type InsightsCacheEntry = {
  data?: DashboardInsights;
  promise?: Promise<DashboardInsights>;
  timestamp: number;
};

const dashboardInsightsCache = new Map<string, InsightsCacheEntry>();

export const invalidateInsightsCache = () => {
  dashboardInsightsCache.clear();
};

async function extractFunctionError(
  error: { message: string; context?: unknown },
  fallback: string,
): Promise<string> {
  if (error.context instanceof Response) {
    try {
      const text = await error.context.clone().text();
      if (text) {
        const parsed = JSON.parse(text) as { error?: unknown };
        if (typeof parsed.error === "string" && parsed.error.trim()) {
          return parsed.error;
        }
        return text;
      }
    } catch {
      // Fall back to default error message below.
    }
  }

  return error.message || fallback;
}

export async function generateInsight(
  employeeId: string,
  month: string,
  force = false,
): Promise<{
  insight: InsightRecord;
  cached: boolean;
}> {
  const { data, error } = await supabase.functions.invoke(
    "generate-insight",
    {
      body: {
        employee_id: employeeId,
        month,
        force,
      },
    },
  );

  if (error) {
    throw new Error(
      await extractFunctionError(
        error,
        "Unable to generate the employee insight.",
      ),
    );
  }

  if (!data?.insight) {
    throw new Error("No insight was returned by the server.");
  }

  invalidateInsightsCache();

  return data;
}

export type ReportPeriod = "month" | "year";

export async function generateTeamReport(
  period: ReportPeriod,
  start: string,
  force = false,
): Promise<{
  report: TeamReportRecord;
  cached: boolean;
}> {
  const { data, error } = await supabase.functions.invoke(
    "generate-team-report",
    {
      body: {
        period,
        start,
        force,
      },
    },
  );

  if (error) {
    throw new Error(
      await extractFunctionError(error, "Unable to generate the team report."),
    );
  }

  if (!data?.report) {
    throw new Error("No team report was returned.");
  }

  invalidateInsightsCache();

  return data;
}


export interface DashboardEmployeeInsight {
  employee_id: string;
  employee_name: string;
  insight_month: string;
  status: InsightStatus;
  facts: InsightFacts;
  insight: InsightContent;
  created_at: string;
}

export interface DashboardInsights {
  team_report: TeamReportRecord | null;
  employee_insights: DashboardEmployeeInsight[];
}


export async function getDashboardInsights(
  period: ReportPeriod,
  start: string,
): Promise<DashboardInsights> {
  const cacheKey = `${period}:${start}`;
  const existing = dashboardInsightsCache.get(cacheKey);
  const now = Date.now();

  if (existing?.data && now - existing.timestamp < INSIGHTS_CACHE_TTL_MS) {
    return existing.data;
  }

  if (existing?.promise) {
    return existing.promise;
  }

  const request = (async (): Promise<DashboardInsights> => {
    const { data, error } = await supabase.functions.invoke(
      "get-dashboard-insights",
      {
        body: { period, start },
      },
    );

    if (error) {
      dashboardInsightsCache.delete(cacheKey);
      throw new Error(
        await extractFunctionError(error, "Unable to load dashboard insights."),
      );
    }

    if (!data) {
      dashboardInsightsCache.delete(cacheKey);
      throw new Error("Unable to load dashboard insights.");
    }

    const result = data as DashboardInsights;
    dashboardInsightsCache.set(cacheKey, {
      data: result,
      timestamp: Date.now(),
    });
    return result;
  })();

  dashboardInsightsCache.set(cacheKey, { promise: request, timestamp: now });
  return request;
}

