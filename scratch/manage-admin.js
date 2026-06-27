const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

// Read .env.local manually
const envPath = path.join(process.cwd(), ".env.local");
let supabaseUrl = "";
let supabaseServiceKey = "";

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  const lines = envContent.split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const parts = trimmed.split("=");
    const key = parts[0]?.trim();
    const val = parts.slice(1).join("=").trim().replace(/^['"]|['"]$/g, ""); // remove wrapping quotes
    if (key === "NEXT_PUBLIC_SUPABASE_URL") supabaseUrl = val;
    if (key === "SUPABASE_SERVICE_ROLE_KEY") supabaseServiceKey = val;
  }
}

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function main() {
  const email = "admin@skullbreaker.com";
  const password = "AdminPassword123!";

  console.log("Checking if user exists:", email);
  
  // 1. Get user or create it
  const { data: users, error: listError } = await supabase.auth.admin.listUsers();
  if (listError) {
    console.error("Error listing users:", listError);
    process.exit(1);
  }

  let user = users.users.find(u => u.email === email);
  if (!user) {
    console.log("User not found, creating user...");
    const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true
    });
    if (createError) {
      console.error("Error creating user:", createError);
      process.exit(1);
    }
    user = newUser.user;
    console.log("User created successfully with ID:", user.id);
  } else {
    console.log("User already exists with ID:", user.id);
  }

  // 2. Add to admin_roles
  console.log("Checking admin role...");
  const { data: role, error: roleError } = await supabase
    .from("admin_roles")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (roleError && roleError.code !== "PGRST116") { // PGRST116 is single row not found
    console.error("Error fetching role:", roleError);
    process.exit(1);
  }

  if (!role) {
    console.log("Role not found, inserting superadmin role...");
    const { error: insertError } = await supabase
      .from("admin_roles")
      .insert({
        user_id: user.id,
        role: "superadmin"
      });
    if (insertError) {
      console.error("Error assigning admin role:", insertError);
      process.exit(1);
    }
    console.log("Admin role assigned successfully!");
  } else {
    console.log("User already has role:", role.role);
  }

  console.log("\nCredentials to use:");
  console.log("Email:", email);
  console.log("Password:", password);
}

main();
