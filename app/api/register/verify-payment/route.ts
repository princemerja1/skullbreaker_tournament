import { NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { createServiceClient } from "@/lib/supabase/server";

export const maxDuration = 60; // Allow Vercel function to run up to 60s for IMAP and OCR operations

interface OCRResult {
  transactionId: string;
  amount: number;
  confidence: "high" | "low";
  reasoning: string;
}

// Helper to run OCR on screenshot URL using Gemini API
async function runOcrOnScreenshot(screenshotUrl: string): Promise<OCRResult | null> {
  const geminiApiKey = process.env.GEMINI_API_KEY;
  if (!geminiApiKey) {
    console.error("Missing GEMINI_API_KEY env variable");
    return null;
  }

  try {
    // 1. Fetch the screenshot image buffer
    const imgResponse = await fetch(screenshotUrl);
    if (!imgResponse.ok) {
      console.error("Failed to fetch payment screenshot from URL:", screenshotUrl);
      return null;
    }
    const buffer = await imgResponse.arrayBuffer();
    const base64Image = Buffer.from(buffer).toString("base64");
    const mimeType = imgResponse.headers.get("content-type") || "image/png";

    // 2. Prepare Gemini request payload
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`;
    
    const prompt = `Analyze this payment receipt or payment screenshot from UPI / FamPay / Paytm / PhonePe / Google Pay. 
Extract:
1. The UPI Ref No / UPI Transaction ID / UTR number (typically 12-digit number for UPI transactions) or FamPay Transaction ID (starts with FPX or similar).
2. The exact amount paid in Rupees (INR).

Return ONLY a JSON object with these exact keys:
- 'transactionId' (string, containing only the digits/characters of the ID, e.g. "314567890123" or "FPX12345", clean of spaces or special formatting)
- 'amount' (number, the exact amount paid, e.g. 100)
- 'confidence' (string, either 'high' or 'low'. Set to 'high' ONLY if the screenshot is clearly readable, the transaction ID and amount are explicitly visible, and it is a successful payment receipt. Set to 'low' if it is a pending screen, failed screen, or details are illegible)
- 'reasoning' (string, brief explanation of what details you found and their readability)

Do not wrap the response in markdown blocks. Output raw JSON.`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType,
                  data: base64Image
                }
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Gemini API error:", errText);
      return null;
    }

    const json = await response.json();
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      console.error("Empty content returned from Gemini API");
      return null;
    }

    return JSON.parse(text) as OCRResult;
  } catch (error) {
    console.error("Error running OCR on screenshot:", error);
    return null;
  }
}

// Helper to look up confirmation email from FamPay in Gmail inbox
async function checkEmailConfirmation(transactionId: string, amount: number): Promise<boolean> {
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;

  if (!emailUser || !emailPass) {
    console.error("Missing EMAIL_USER or EMAIL_PASS environment variables");
    return false;
  }

  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: {
      user: emailUser,
      pass: emailPass,
    },
    logger: false,
  });

  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");
    
    try {
      const cleanTxId = transactionId.trim().toLowerCase();
      console.log(`Searching IMAP for transactionId: "${cleanTxId}" with amount: ${amount}`);

      // 1. First, search for the transaction ID directly
      let searchResults = (await client.search({ text: cleanTxId })) || [];
      if (searchResults.length === 0) {
        searchResults = (await client.search({ body: cleanTxId })) || [];
      }

      // 2. If nothing is found, fall back to searching for FamPay or payment emails from the last 12 hours
      if (searchResults.length === 0) {
        const sinceDate = new Date();
        sinceDate.setHours(sinceDate.getHours() - 12);
        searchResults = (await client.search({ 
          since: sinceDate,
          or: [
            { text: "fampay" },
            { text: "received" }
          ]
        })) || [];
      }

      console.log(`Found ${searchResults.length} candidate emails. Parsing and matching...`);

      // 3. Inspect the search results
      for (const uid of searchResults) {
        const msg = await client.fetchOne(uid, { source: true });
        if (msg && msg.source) {
          const parsed = await simpleParser(msg.source);
          const bodyText = (parsed.text || parsed.html || "").toLowerCase();
          const subject = (parsed.subject || "").toLowerCase();

          // Strip spaces and special chars to match transaction ID robustly
          const cleanBody = bodyText.replace(/[\s-]/g, "");
          const cleanSubject = subject.replace(/[\s-]/g, "");
          const cleanSearchId = cleanTxId.replace(/[\s-]/g, "");

          const matchesTxId = cleanBody.includes(cleanSearchId) || cleanSubject.includes(cleanSearchId);
          
          // Match the amount (look for numbers like "100" or "100.00" or "Rs. 100")
          const hasAmount = bodyText.includes(amount.toString()) || subject.includes(amount.toString());

          if (matchesTxId && hasAmount) {
            console.log(`Email MATCHED! Subject: "${parsed.subject}"`);
            return true;
          }
        }
      }
    } finally {
      lock.release();
    }
  } catch (error) {
    console.error("IMAP matching error:", error);
  } finally {
    await client.logout();
  }

  return false;
}

export async function POST(request: Request) {
  try {
    const { teamId } = await request.json();

    if (!teamId || typeof teamId !== "string") {
      return NextResponse.json({ error: "Invalid or missing teamId" }, { status: 400 });
    }

    const supabase = createServiceClient();

    // 1. Fetch team and related tournament details
    const { data: team, error: teamError } = await supabase
      .from("tournament_teams")
      .select("*, tournaments(*)")
      .eq("id", teamId)
      .single();

    if (teamError || !team) {
      return NextResponse.json({ error: "Team registration not found" }, { status: 404 });
    }

    const tournament = team.tournaments;
    if (!tournament) {
      return NextResponse.json({ error: "Tournament details not found" }, { status: 404 });
    }

    // Check if auto-verification is disabled for this tournament
    if (tournament.auto_verify === false) {
      await handlePaymentNotification(teamId, "pending", { autoVerifyDisabled: true });
      return NextResponse.json({
        success: true,
        status: "pending",
        reason: "Auto-verification is disabled for this tournament. Queued for manual approval.",
      });
    }

    // 2. If already verified, return successful result immediately
    if (team.payment_status === "verified" || team.payment_status === "rejected") {
      return NextResponse.json({
        success: true,
        status: team.payment_status,
        registrationId: team.registration_id,
        roomSlot: team.room_slot,
      });
    }

    if (!team.payment_screenshot_url) {
      await handlePaymentNotification(teamId, "pending", { reason: "No screenshot uploaded" });
      return NextResponse.json({
        success: true,
        status: "pending",
        reason: "No payment receipt screenshot was uploaded.",
      });
    }

    // 3. Step 1: Run OCR on screenshot
    console.log(`Running OCR on screenshot: ${team.payment_screenshot_url}`);
    const ocrResult = await runOcrOnScreenshot(team.payment_screenshot_url);
    
    if (!ocrResult) {
      await handlePaymentNotification(teamId, "pending", { reason: "OCR failed to read transaction ID" });
      return NextResponse.json({
        success: true,
        status: "pending",
        reason: "We can't see the transaction ID in the image. For that reason, an admin will manually verify it. Your team status will be verified before 1 hour.",
      });
    }

    console.log("OCR Result:", ocrResult);

    const { transactionId, amount, confidence } = ocrResult;
    
    // Save extracted transaction ID to database so admins can see it even if email check fails
    if (transactionId) {
      await supabase
        .from("tournament_teams")
        .update({ transaction_id: transactionId })
        .eq("id", teamId);
    }

    // Check if the amount matches the tournament entry fee
    const expectedAmount = tournament.entry_fee;
    const matchesAmount = Math.abs(amount - expectedAmount) < 1;

    if (confidence !== "high" || !transactionId || !matchesAmount) {
      let failReason = "We can't see the transaction ID in the image. For that reason, an admin will manually verify it. Your team status will be verified before 1 hour.";
      let shortReason = "OCR confidence low or transaction ID missing";
      if (transactionId && !matchesAmount) {
        failReason = `Extracted amount (₹${amount}) does not match tournament entry fee (₹${expectedAmount}). Queued for manual approval.`;
        shortReason = `Extracted amount (₹${amount}) mismatch (expected ₹${expectedAmount})`;
      }
      await handlePaymentNotification(teamId, "pending", { reason: shortReason });
      return NextResponse.json({
        success: true,
        status: "pending",
        reason: failReason,
        extractedDetails: { transactionId, amount },
      });
    }

    // 4. Step 2: Query IMAP for FamPay payment email confirmation
    const emailMatched = await checkEmailConfirmation(transactionId, amount);

    if (!emailMatched) {
      await handlePaymentNotification(teamId, "pending", { reason: "Email confirmation not found in inbox" });
      return NextResponse.json({
        success: true,
        status: "pending",
        reason: "Email confirmation not found in inbox yet. We will verify it manually.",
        extractedDetails: { transactionId, amount },
      });
    }

    // 5. Step 3: Match found! Auto-verify the team
    console.log("Match confirmed. Processing auto-approval for team:", team.team_name);

    let roomSlot = team.room_slot;
    let finalRegId = team.registration_id;

    // Generate Final Registration ID if it's currently pending
    if (team.registration_id?.startsWith("PENDING-")) {
      const seq = tournament.registration_seq || 0;
      const newSeq = seq + 1;
      finalRegId = `${tournament.slug.toUpperCase()}-${newSeq.toString().padStart(4, "0")}`;
      
      // Update seq in tournaments table
      await supabase
        .from("tournaments")
        .update({ registration_seq: newSeq })
        .eq("id", tournament.id);
    }

    // Allocate room slot for BGMI (starts at 5) or Free Fire (starts at 1) if not already set
    if ((tournament.game === "BGMI" || tournament.game === "Free Fire") && !roomSlot) {
      const { data: existingTeams } = await supabase
        .from("tournament_teams")
        .select("room_slot")
        .eq("tournament_id", tournament.id)
        .eq("payment_status", "verified")
        .not("room_slot", "is", null);

      const usedSlots = new Set(existingTeams?.map((t) => t.room_slot) || []);
      let nextSlot = tournament.game === "Free Fire" ? 1 : 5;
      while (usedSlots.has(nextSlot)) {
        nextSlot++;
      }
      roomSlot = nextSlot;
    }

    // Update team to verified status
    const { error: updateError } = await supabase
      .from("tournament_teams")
      .update({
        payment_status: "verified",
        registration_id: finalRegId,
        room_slot: roomSlot,
        transaction_id: transactionId,
      })
      .eq("id", teamId);

    if (updateError) {
      console.error("Failed to update verified team in DB:", updateError);
      await handlePaymentNotification(teamId, "pending", { reason: "Failed to save verified status" });
      return NextResponse.json({
        success: true,
        status: "pending",
        reason: "Auto-matched, but failed to save status. Queued for manual approval.",
        extractedDetails: { transactionId, amount },
      });
    }

    await handlePaymentNotification(teamId, "verified");
    return NextResponse.json({
      success: true,
      status: "verified",
      registrationId: finalRegId,
      roomSlot: roomSlot,
      extractedDetails: { transactionId, amount },
    });
  } catch (error: any) {
    console.error("verify-payment API error:", error?.message || error);
    return NextResponse.json(
      { error: error?.message || "Failed to process payment verification" },
      { status: 500 }
    );
  }
}

async function handlePaymentNotification(
  teamId: string,
  status: "verified" | "pending",
  details?: { autoVerifyDisabled?: boolean; reason?: string }
) {
  try {
    const supabase = createServiceClient();
    
    // Fetch team and tournament info
    const { data: team, error } = await supabase
      .from("tournament_teams")
      .select("*, tournaments(*)")
      .eq("id", teamId)
      .single();
      
    if (error || !team) return;

    const tournament = team.tournaments;
    const tournamentName = tournament?.name || "Tournament";
    const teamName = team.team_name;
    const userId = team.user_id;

    const { broadcastNotification } = await import("@/lib/broadcast-notifications");

    if (status === "verified") {
      // 1. Admin notification
      await broadcastNotification({
        target: "admin",
        title: "Team Auto-Verified",
        message: `Team "${teamName}" registered and auto-verified for "${tournamentName}".`,
        type: "verify_team_auto",
        link: `/admin/tournaments/${tournament.id}`
      });

      // 2. Captain notification
      if (userId) {
        await broadcastNotification({
          target: "user",
          userId: userId,
          title: "Team Approved!",
          message: `Your team "${teamName}" has been approved for "${tournamentName}".`,
          type: "team_approved",
          link: `/profile`
        });
      }
    } else {
      // status is pending (yet to be verified)
      let msg = `Team "${teamName}" registered and is yet to be verified for "${tournamentName}".`;
      if (details?.autoVerifyDisabled) {
        msg = `Team "${teamName}" registered and is yet to be verified for "${tournamentName}" (Auto-verify disabled).`;
      } else if (details?.reason) {
        msg = `Team "${teamName}" registered and is yet to be verified for "${tournamentName}" (${details.reason}).`;
      }

      await broadcastNotification({
        target: "admin",
        title: "Team Pending Verification",
        message: msg,
        type: "verify_team_pending",
        link: `/admin/verify`
      });
    }
  } catch (err) {
    console.error("Error in handlePaymentNotification:", err);
  }
}
