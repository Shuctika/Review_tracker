
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed." }, 405);
  }

  try {
    const { period, start } = await req.json();

    if (period !== "month" && period !== "year") {
      return json({ error: 'period must be "month" or "year".' }, 400);
    }

    const validStart =
      period === "month"
        ? /^\d{4}-(0[1-9]|1[0-2])-01$/.test(String(start))
        : /^\d{4}-01-01$/.test(String(start));

    if (!validStart) {
      return json({ error: "Invalid period start date." }, 400);
    }

    const [year, month] = String(start).split("-").map(Number);

    const end = (
      period === "month"
        ? new Date(Date.UTC(year, month, 1))
        : new Date(Date.UTC(year + 1, 0, 1))
    )
      .toISOString()
      .slice(0, 10);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const [
      { data: teamReport, error: teamError },
      { data: insights, error: insightError },
      { data: employees, error: employeeError },
    ] = await Promise.all([
      supabase
        .from("team_reports")
        .select("*")
        .eq("period_type", period)
        .eq("period_start", start)
        .maybeSingle(),

      supabase
        .from("employee_insights")
        .select("*")
        .gte("insight_month", start)
        .lt("insight_month", end),

      supabase
        .from("employees")
        .select("id, full_name")
        .eq("role", "employee"),
    ]);

    if (teamError) throw teamError;
    if (insightError) throw insightError;
    if (employeeError) throw employeeError;

    const employeeNames = new Map(
      (employees ?? []).map((employee) => [
        employee.id,
        employee.full_name,
      ]),
    );

    const employeeInsights = (insights ?? []).map((item) => ({
      employee_id: item.employee_id,
      employee_name: employeeNames.get(item.employee_id) ?? "Employee",
      insight_month: item.insight_month,
      status: item.status,
      facts: item.facts,
      insight: item.insight,
      created_at: item.created_at,
    }));

    return json({
      team_report: teamReport,
      employee_insights: employeeInsights,
    });
  } catch (err) {
    console.error(err);

    return json(
      {
        error:
          err instanceof Error ? err.message : "Unable to load dashboard insights.",
      },
      500,
    );
  }
});
