import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

// Load environment from .env.local or .env
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Error: Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  console.error("Please configure your .env.local file before running seed.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false }
});

async function seed() {
  console.log("=================================================================");
  console.log("SKULLBREAKER ESPORTS PLATFORM - DATABASE SEED INITIALIZATION");
  console.log("=================================================================");
  console.log(`Connecting to: ${supabaseUrl}`);

  // 1. Seed Default Organization (Safe Public Record)
  console.log("\n[1/4] Ensuring default demonstration organization exists...");
  const defaultOrg = {
    name: "Apex Esports League",
    slug: "apex-league",
    tagline: "Premier Tier-1 Competitive Community",
    primary_color: "#ef4444",
    accent_color: "#f97316",
    dark_bg_color: "#09090b",
    deal_status: "active",
    features: {
      obs_overlays: true,
      custom_branding: true,
      live_streaming: true,
      ban_system: true,
      max_tournaments: 25,
      max_teams_per_tournament: 128
    }
  };

  const { data: existingOrg, error: orgFindErr } = await supabase
    .from("organizations")
    .select("id, slug")
    .eq("slug", defaultOrg.slug)
    .maybeSingle();

  let orgId = existingOrg?.id;

  if (!orgId) {
    const { data: insertedOrg, error: orgInsertErr } = await supabase
      .from("organizations")
      .insert(defaultOrg)
      .select("id")
      .single();

    if (orgInsertErr) {
      console.warn("Notice: Organization insert skipped or restricted:", orgInsertErr.message);
    } else {
      orgId = insertedOrg.id;
      console.log(`  -> Created demo organization: ${defaultOrg.slug} (${orgId})`);
    }
  } else {
    console.log(`  -> Demo organization '${defaultOrg.slug}' already exists.`);
  }

  // 2. Seed Default Prepaid Plans
  console.log("\n[2/4] Ensuring prepaid subscription plans are seeded...");
  const defaultPlans = [
    {
      id: "starter_pack",
      name: "Starter Pass",
      price_inr: 999.00,
      tournament_credits: 2,
      max_teams_per_tournament: 64,
      badge_text: "Community",
      features: { obs_overlays: false, custom_branding: true, live_streaming: true, ban_system: true },
      is_active: true,
      sort_order: 1
    },
    {
      id: "pro_pack",
      name: "Pro Series Pack",
      price_inr: 2199.00,
      tournament_credits: 5,
      max_teams_per_tournament: 128,
      badge_text: "Most Popular",
      features: { obs_overlays: true, custom_branding: true, live_streaming: true, ban_system: true },
      is_active: true,
      sort_order: 2
    },
    {
      id: "elite_pack",
      name: "Elite League Pass",
      price_inr: 3999.00,
      tournament_credits: 10,
      max_teams_per_tournament: 256,
      badge_text: "Best Value",
      features: { obs_overlays: true, custom_branding: true, live_streaming: true, ban_system: true },
      is_active: true,
      sort_order: 3
    }
  ];

  for (const plan of defaultPlans) {
    const { error: planErr } = await supabase
      .from("prepaid_plans")
      .upsert(plan, { onConflict: "id" });
    if (planErr) {
      console.warn(`  -> Notice: Prepaid plan '${plan.id}' upsert note:`, planErr.message);
    } else {
      console.log(`  -> Verified prepaid plan: ${plan.id}`);
    }
  }

  // 3. Seed Default Tournament Templates
  console.log("\n[3/4] Ensuring standard tournament qualifier templates exist...");
  const templates = [
    {
      name: "32 Teams â†’ 16 Finalists (1 Round)",
      description: "2 Groups of 16 teams. Top 8 from each group advance directly to the Finals.",
      game: "BGMI",
      icon: "trophy",
      is_builtin: true,
      config: {
        stages: [
          {
            stage_order: 1,
            stage_name: "Qualifiers (Round 1)",
            stage_type: "qualifier",
            teams_per_group: 16,
            qualify_count: 8,
            matches_per_group: 3,
            seeding_method: "serpentine"
          },
          {
            stage_order: 2,
            stage_name: "Grand Finals",
            stage_type: "final",
            teams_per_group: 16,
            matches_per_group: 6
          }
        ]
      }
    },
    {
      name: "64 Teams â†’ Semi-Finals â†’ Finals (2 Rounds)",
      description: "4 Groups of 16 â†’ Top 8 advance to 2 Semi-Final groups â†’ Top 8 to Grand Finals.",
      game: "BGMI",
      icon: "layers",
      is_builtin: true,
      config: {
        stages: [
          {
            stage_order: 1,
            stage_name: "Round 1 (64 Teams)",
            stage_type: "qualifier",
            teams_per_group: 16,
            qualify_count: 8,
            matches_per_group: 2,
            seeding_method: "random"
          },
          {
            stage_order: 2,
            stage_name: "Semi-Finals (32 Teams)",
            stage_type: "semifinal",
            teams_per_group: 16,
            qualify_count: 8,
            matches_per_group: 4,
            seeding_method: "serpentine"
          },
          {
            stage_order: 3,
            stage_name: "Grand Finals (16 Teams)",
            stage_type: "final",
            teams_per_group: 16,
            matches_per_group: 6
          }
        ]
      }
    }
  ];

  for (const tmpl of templates) {
    const { error: tmplErr } = await supabase
      .from("tournament_templates")
      .upsert(tmpl, { onConflict: "name" });
    if (tmplErr) {
      console.warn(`  -> Notice: Template '${tmpl.name}' upsert note:`, tmplErr.message);
    } else {
      console.log(`  -> Verified tournament template: ${tmpl.name}`);
    }
  }

  // 4. Seed Standard Sample Tournaments (Safe Dummy Data)
  console.log("\n[4/4] Ensuring demo showcase tournament exists...");
  const demoTourney = {
    slug: "championship-demo-season",
    name: "Open Community Cup S1",
    game: "BGMI",
    format: "points",
    registration_prefix: "OCC-S1",
    status: "registration",
    entry_fee: 0,
    prize_pool: "â‚¹10,000",
    max_teams: 16,
    is_multi_stage: false,
    group_size: 16,
    registration_type: "finite",
    auto_verify: true,
    is_multiple_days: false,
    start_date: new Date(Date.now() + 86400000 * 7).toISOString(),
    description: "Welcome to the Open Community Cup. Test registration and leaderboard pipelines safely in development.",
    point_system: {
      kill_points: 1,
      placement: {
        "1": 15, "2": 12, "3": 10, "4": 8, "5": 6, "6": 4,
        "7": 2, "8": 1, "9": 1, "10": 1, "11": 1, "12": 1
      }
    }
  };

  const { error: tErr } = await supabase
    .from("tournaments")
    .upsert(demoTourney, { onConflict: "slug" });

  if (tErr) {
    console.warn("  -> Notice: Demo tournament upsert note:", tErr.message);
  } else {
    console.log(`  -> Verified demo tournament: ${demoTourney.slug}`);
  }

  console.log("\n=================================================================");
  console.log("DATABASE SEED COMPLETED SUCCESSFULLY");
  console.log("=================================================================");
}

seed().catch((err) => {
  console.error("Database seed failed:", err);
  process.exit(1);
});

