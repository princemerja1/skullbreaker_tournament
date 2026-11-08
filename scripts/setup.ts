import fs from "fs";
import path from "path";
import readline from "readline";

const projectRoot = process.cwd();

console.log("=================================================================");
console.log("ESPORTS TOURNAMENT PLATFORM — FIRST-RUN SETUP & ONBOARDING WIZARD");
console.log("=================================================================");

async function setup() {
  const envExamplePath = path.join(projectRoot, ".env.example");
  const envLocalPath = path.join(projectRoot, ".env.local");

  // 1. Verify / Create .env.local
  if (!fs.existsSync(envLocalPath)) {
    if (fs.existsSync(envExamplePath)) {
      fs.copyFileSync(envExamplePath, envLocalPath);
      console.log("[✓] Created .env.local from .env.example template.");
    } else {
      console.error("[!] Warning: .env.example not found.");
    }
  } else {
    console.log("[✓] Existing .env.local detected.");
  }

  // 2. Validate environment
  console.log("\n[Checking Environment Configuration...]");
  const envContent = fs.readFileSync(envLocalPath, "utf-8");
  const hasSupabaseUrl = envContent.includes("NEXT_PUBLIC_SUPABASE_URL=http");
  const hasAnonKey = envContent.includes("NEXT_PUBLIC_SUPABASE_ANON_KEY=") && !envContent.includes("your-anon-key");

  if (!hasSupabaseUrl || !hasAnonKey) {
    console.log("[!] Action required: Please configure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  } else {
    console.log("[✓] Core database environment variables appear configured.");
  }

  // 3. Verify Database Schema Generation
  console.log("\n[Verifying Authoritative Database Schema...]");
  const schemaPath = path.join(projectRoot, "supabase", "schema.sql");
  if (fs.existsSync(schemaPath)) {
    const stats = fs.statSync(schemaPath);
    console.log(`[✓] Authoritative schema is ready (${(stats.size / 1024).toFixed(1)} KB).`);
  } else {
    console.log("[!] Generating schema.sql from migrations...");
    require("./generate-schema.js");
  }

  console.log("\n=================================================================");
  console.log("NEXT STEPS TO LAUNCH YOUR APPLICATION:");
  console.log("=================================================================");
  console.log("1. Apply database schema: Run 'supabase/schema.sql' in your Supabase SQL Editor.");
  console.log("2. Seed starter templates: Run 'npm run db:seed'.");
  console.log("3. Start development server: Run 'npm run dev'.");
  console.log("4. View platform: Open http://localhost:3000.");
  console.log("5. Rebrand platform: Read 'docs/REBRANDING.md'.");
  console.log("=================================================================\n");
}

setup().catch(err => {
  console.error("Setup wizard error:", err);
});

