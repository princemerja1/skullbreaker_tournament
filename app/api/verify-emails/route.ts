import { NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { createServiceClient } from "@/lib/supabase/server";

export const maxDuration = 60;

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const url = new URL(request.url);
  const secret = url.searchParams.get("secret");
  const { isAdminAuthenticated } = await import("@/lib/auth");
  const isAdmin = await isAdminAuthenticated();

  if (
    !isAdmin &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}` &&
    secret !== process.env.CRON_SECRET
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;

  if (!emailUser || !emailPass) {
    return NextResponse.json(
      { error: "EMAIL_USER and EMAIL_PASS environment variables are required" },
      { status: 500 }
    );
  }

  // DEBUG INFO ARRAY
  const debugLogs: string[] = [];
  const log = (msg: string) => {
    console.log(msg);
    debugLogs.push(msg);
  };

  log("Starting email verification...");

  const supabase = createServiceClient();
  const { data: pendingTeams, error: fetchError } = await supabase
    .from("teams")
    .select("id, team_name, payment_id")
    .eq("payment_status", "pending");

  if (fetchError) {
    log(`Failed to fetch pending teams: ${fetchError.message}`);
    return NextResponse.json({ error: fetchError.message, debugLogs }, { status: 500 });
  }

  if (!pendingTeams || pendingTeams.length === 0) {
    log("No pending teams found in the database. Nothing to verify.");
    return NextResponse.json({ message: "No pending teams", debugLogs, verifiedCount: 0 });
  }

  log(`Found ${pendingTeams.length} pending teams in DB.`);
  pendingTeams.forEach(t => log(`- Team: ${t.team_name}, Pending Payment ID: ${t.payment_id}`));

  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user: emailUser, pass: emailPass },
    logger: false,
  });

  try {
    await client.connect();
    log("Connected to IMAP successfully.");
    
    const lock = await client.getMailboxLock("INBOX");
    try {
      log("Inbox locked for reading.");
      const messages = [];
      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
      const searchCriteria = { unseen: true, since: twoDaysAgo };
      
      for await (const message of client.fetch(searchCriteria, { source: true })) {
        messages.push(message);
      }

      log(`Found ${messages.length} unseen emails from the last 2 days.`);

      if (messages.length === 0) {
        return NextResponse.json({ message: "No new unseen emails found", debugLogs, verifiedCount: 0 });
      }

      let allEmailsText = "";
      const processedUids: number[] = [];

      for (const msg of messages) {
        if (!msg.source) continue;
        const parsed = await simpleParser(msg.source);
        const text = parsed.text || "";
        const subject = parsed.subject || "";
        allEmailsText += `\n---SUBJECT---\n${subject}\n---BODY---\n${text}\n`;
        processedUids.push(msg.uid);
      }

      log(`Combined email text length: ${allEmailsText.length} characters.`);

      const teamsToVerify = [];
      const uppercaseEmailText = allEmailsText.toUpperCase();
      
      for (const team of pendingTeams) {
        if (!team.payment_id || team.payment_id.trim().length < 5) {
          log(`Skipping team ${team.team_name}: Payment ID is empty or too short.`);
          continue;
        }
        
        const storedId = team.payment_id.trim().toUpperCase();
        
        // Direct substring check
        if (uppercaseEmailText.includes(storedId)) {
          log(`MATCH FOUND for team ${team.team_name} with ID ${storedId}!`);
          teamsToVerify.push(team.id);
        } else {
          log(`No match for team ${team.team_name} with ID ${storedId}.`);
        }
      }

      let verifiedCount = 0;
      if (teamsToVerify.length > 0) {
        const { error: updateError } = await supabase
          .from("teams")
          .update({ payment_status: "paid" })
          .in("id", teamsToVerify);

        if (updateError) {
          log(`Failed to update teams: ${updateError.message}`);
        } else {
          verifiedCount = teamsToVerify.length;
          log(`Successfully verified ${verifiedCount} teams in database!`);
        }
      }

      // DO NOT mark as seen during debugging, so user can test repeatedly.
      // Uncomment this line to enable marking as seen in production.
      // if (processedUids.length > 0) await client.messageFlagsAdd(processedUids, ["\\Seen"]);
      log("Note: Emails were intentionally left as UNSEEN for debugging purposes.");

      return NextResponse.json({
        message: `Email verification complete. Verified ${verifiedCount} teams.`,
        verifiedCount,
        debugLogs,
      });
      
    } finally {
      lock.release();
    }
  } catch (error: any) {
    log(`Email verification error: ${error.message}`);
    return NextResponse.json({ error: error.message, debugLogs }, { status: 500 });
  } finally {
    await client.logout();
    log("Logged out of IMAP.");
  }
}
