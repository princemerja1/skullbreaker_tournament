import { NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { createServiceClient } from "@/lib/supabase/server";

export const maxDuration = 60; // Allow Vercel function to run up to 60s for IMAP and OCR operations

interface OCRResult {
  transactionId: string;
  upiRefNo?: string;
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
1. The primary Transaction ID, typically starting with FMPIB, FPX, or similar (for FamPay/FamApp) or the transaction ID for Paytm/PhonePe/GPay.
2. The UPI Ref No / UTR number (typically 12-digit number starting with 3, 4, 5, or 6) if visible.
3. The exact amount paid in Rupees (INR).

Return ONLY a JSON object with these exact keys:
- 'transactionId' (string, containing only the alphanumeric characters of the primary transaction ID, e.g. "FMPIB6186817940" or "FPX12345", clean of spaces, dashes, or special formatting)
- 'upiRefNo' (string, optional, the 12-digit UPI UTR / Ref number if separately visible, e.g. "619785313148")
- 'amount' (number, the exact amount paid, e.g. 100)
- 'confidence' (string, either 'high' or 'low'. Set to 'high' ONLY if the screenshot is clearly readable, the transaction ID and amount are explicitly visible, and it is a successful/completed payment. Set to 'low' if it is a pending screen, failed screen, or details are illegible)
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

function normalizeTransactionId(id: string): string {
  return id
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1")
    .replace(/S/g, "5")
    .replace(/Z/g, "2")
    .replace(/B/g, "8")
    .replace(/G/g, "6");
}

function matchAmountInText(text: string, targetAmount: number): boolean {
  const regex = /(?:rs\.?|₹|inr)?\s*(\d+(?:\.\d+)?)/gi;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const val = parseFloat(match[1]);
    if (Math.abs(val - targetAmount) < 0.05) {
      return true;
    }
  }
  return text.includes(targetAmount.toString());
}

// Helper to look up confirmation email from FamPay in Gmail inbox
async function checkEmailConfirmation(transactionId: string, amount: number, upiRefNo?: string): Promise<boolean> {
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
      console.log(`Fetching last 5 emails from no-reply@famapp.in to match: TxID="${transactionId}", UTR="${upiRefNo || ''}", Amount=${amount}`);

      // 1. Search for emails from no-reply@famapp.in
      const searchResults = (await client.search({
        from: "no-reply@famapp.in"
      })) || [];

      console.log(`Found ${searchResults.length} emails from no-reply@famapp.in.`);

      // 2. Take the last 5 emails (newest first)
      const latest5 = searchResults.slice(-5).reverse();

      const normalizedTxId = normalizeTransactionId(transactionId);
      const normalizedUpiRef = upiRefNo ? normalizeTransactionId(upiRefNo) : "";

      // 3. Inspect the search results
      for (const uid of latest5) {
        const msg = await client.fetchOne(uid, { source: true });
        if (msg && msg.source) {
          const parsed = await simpleParser(msg.source);
          const bodyText = (parsed.text || parsed.html || "").toLowerCase();
          const subject = (parsed.subject || "").toLowerCase();
          const combinedText = `${subject}\n${bodyText}`;

          const normalizedEmailText = normalizeTransactionId(combinedText);
          const matchesTxId = normalizedEmailText.includes(normalizedTxId);
          const matchesUpiRef = normalizedUpiRef ? normalizedEmailText.includes(normalizedUpiRef) : false;
          
          // Match the amount (look for numeric values close to the target)
          const matchesAmount = matchAmountInText(combinedText, amount);

          if ((matchesTxId || matchesUpiRef) && matchesAmount) {
            console.log(`Email MATCHED! Subject: "${parsed.subject}", UID: ${uid}`);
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

    const { transactionId, upiRefNo, amount, confidence } = ocrResult;
    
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
        extractedDetails: { transactionId, amount, upiRefNo },
      });
    }

    // 4. Step 2: Query IMAP for FamPay payment email confirmation
    const emailMatched = await checkEmailConfirmation(transactionId, amount, upiRefNo);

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
