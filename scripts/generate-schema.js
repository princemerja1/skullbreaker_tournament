const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const migDir = path.join(projectRoot, 'supabase', 'migrations');
const files = fs.readdirSync(migDir).sort();

let header = '-- =============================================================================\n';
header += '-- AUTHORITATIVE DATABASE SCHEMA - SKULLBREAKER TOURNAMENT PLATFORM\n';
header += '-- Generated systematically from all chronological versioned migrations\n';
header += '-- Source of Truth Directory: supabase/migrations/\n';
header += '-- =============================================================================\n';
header += '-- Prerequisites: PostgreSQL 14+ or Supabase instance with pgcrypto / uuid-ossp\n';
header += '-- =============================================================================\n\n';
header += 'CREATE EXTENSION IF NOT EXISTS "uuid-ossp";\n';
header += 'CREATE EXTENSION IF NOT EXISTS "pgcrypto";\n\n';

let body = '';
files.forEach((f, idx) => {
  body += '-- -----------------------------------------------------------------------------\n';
  body += `-- Migration [${idx + 1}/${files.length}]: ${f}\n`;
  body += '-- -----------------------------------------------------------------------------\n';
  let content = fs.readFileSync(path.join(migDir, f), 'utf-8');
  content = content.replace(/-- WARNING: This schema is for context only and is not meant to be run\.\r?\n-- Table order and constraints may not be valid for execution\.\r?\n/g, '');
  body += content.trim() + '\n\n';
});

const full = header + body;
fs.writeFileSync(path.join(projectRoot, 'supabase', 'schema.sql'), full, 'utf-8');
console.log(`Generated authoritative supabase/schema.sql (${full.length} bytes, ${full.split('\n').length} lines).`);

