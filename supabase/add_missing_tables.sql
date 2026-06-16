-- ==========================================
-- SKULLBREAKER ESPORTS V2
-- Missing Tables & Columns Migration
-- Run this in your Supabase SQL Editor
-- ==========================================

-- 1. Add description to tournaments (Required for Admin Tournament Creator)
ALTER TABLE tournaments 
ADD COLUMN IF NOT EXISTS description TEXT;


-- 2. Create Support Inbox Table (Required for /contact and /admin/inbox)
CREATE TABLE IF NOT EXISTS contact_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS for contact_messages
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

-- Allow anyone to submit a contact message (the website uses this)
-- First drop the policy if it exists to avoid errors, then recreate
DROP POLICY IF EXISTS "Public insert contact_messages" ON contact_messages;
CREATE POLICY "Public insert contact_messages" ON contact_messages FOR INSERT WITH CHECK (true);

-- (Admins can read/update these using the Service Role Key via Next.js Server Actions)
