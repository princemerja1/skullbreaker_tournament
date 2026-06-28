const { createClient } = require("@supabase/supabase-js");
const fs = require("fs");
const path = require("path");

// Load env variables
const envPath = path.resolve(__dirname, "..", ".env.local");
if (!fs.existsSync(envPath)) {
  console.error("Missing .env.local file in project root");
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, "utf-8");
const env = {};
envContent.split("\n").forEach(line => {
  const [key, ...values] = line.split("=");
  if (key && values.length > 0) {
    env[key.trim()] = values.join("=").trim().replace(/['"]/g, "");
  }
});

const supabaseUrl = env["NEXT_PUBLIC_SUPABASE_URL"];
const supabaseKey = env["SUPABASE_SERVICE_ROLE_KEY"];

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase URL or Service Role Key in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Tables ordered by dependency chain (parent tables first)
const tables = [
  "org_teams",
  "org_players",
  "sponsors",
  "content",
  "careers",
  "contact_messages",
  "tournaments",
  "tournament_teams",
  "tournament_players",
  "tournament_matches",
  "match_results",
  "match_player_results",
  "pending_registrations",
  "admin_roles"
];

function formatValue(val) {
  if (val === null || val === undefined) {
    return 'NULL';
  }
  if (typeof val === 'boolean') {
    return val ? 'TRUE' : 'FALSE';
  }
  if (typeof val === 'number') {
    return val;
  }
  if (typeof val === 'object') {
    const escapedJson = JSON.stringify(val).replace(/'/g, "''");
    return `'${escapedJson}'::jsonb`;
  }
  const escapedStr = val.toString().replace(/'/g, "''");
  return `'${escapedStr}'`;
}

async function fetchTableData(tableName) {
  let allRows = [];
  let page = 0;
  const pageSize = 1000;
  let hasMore = true;

  while (hasMore) {
    const { data, error } = await supabase
      .from(tableName)
      .select("*")
      .range(page * pageSize, (page + 1) * pageSize - 1);

    if (error) {
      throw new Error(`Error fetching table ${tableName}: ${error.message}`);
    }

    if (data && data.length > 0) {
      allRows.push(...data);
    }

    if (!data || data.length < pageSize) {
      hasMore = false;
    } else {
      page++;
    }
  }

  return allRows;
}

async function main() {
  console.log("Starting Supabase database backup...");
  
  // Create backups directory
  const backupsDir = path.resolve(__dirname, "..", "backups");
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir);
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const sqlFile = path.join(backupsDir, `backup_${timestamp}.sql`);
  const jsonFile = path.join(backupsDir, `backup_${timestamp}.json`);

  let sqlContent = `-- Supabase Data Backup Generated at ${new Date().toISOString()}\n`;
  sqlContent += `-- Project: ${supabaseUrl}\n\n`;
  sqlContent += `BEGIN;\n\n`;

  const jsonData = {};

  for (const table of tables) {
    console.log(`Fetching data for table: ${table}...`);
    try {
      const rows = await fetchTableData(table);
      console.log(`Fetched ${rows.length} rows from ${table}`);
      jsonData[table] = rows;

      if (rows.length > 0) {
        sqlContent += `-- Data for table ${table}\n`;
        sqlContent += `ALTER TABLE "${table}" DISABLE TRIGGER ALL;\n`;

        for (const row of rows) {
          const keys = Object.keys(row);
          const cols = keys.map(k => `"${k}"`).join(", ");
          const vals = keys.map(k => formatValue(row[k])).join(", ");
          sqlContent += `INSERT INTO "${table}" (${cols}) VALUES (${vals}) ON CONFLICT DO NOTHING;\n`;
        }

        sqlContent += `ALTER TABLE "${table}" ENABLE TRIGGER ALL;\n\n`;
      }
    } catch (err) {
      console.warn(`⚠️ Warning: Could not backup table "${table}". Details: ${err.message}`);
      sqlContent += `-- Warning: Could not backup table "${table}" (${err.message})\n\n`;
    }
  }

  sqlContent += `COMMIT;\n`;

  // Write files
  fs.writeFileSync(sqlFile, sqlContent, "utf-8");
  fs.writeFileSync(jsonFile, JSON.stringify(jsonData, null, 2), "utf-8");

  console.log(`\n🎉 Backup successful!`);
  console.log(`SQL Dump: ${sqlFile}`);
  console.log(`JSON Dump: ${jsonFile}`);
}

main().catch(err => {
  console.error("Backup failed:", err);
  process.exit(1);
});
