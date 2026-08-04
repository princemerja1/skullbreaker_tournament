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
    
    const prompt = `Analyze this payment receipt or payment screenshot from UPI / FamPay / Paytm / PhonePe / Google Pay / BHIM / Cred / Bank App. 

Extract:
1. The UPI transaction ID / UTR / Ref No / RRN (digits or alphanumeric reference number of any length, e.g. "620334088074", "31978531314", "FMPIB6186817940"). This is labeled as "UPI transaction ID", "UPI Ref No", "UTR", "RRN", or "Ref No".
2. The primary App or Bank Transaction ID if present (e.g. "FMPIB6186817940", "FPX12345", or Google transaction ID like "CICAgJjJ7oyCEA").
3. The exact amount paid in Rupees (INR).

Return ONLY a JSON object with these exact keys:
- 'transactionId' (string, primary transaction ID or UPI transaction ID, clean of spaces/dashes)
- 'upiRefNo' (string, optional, the UPI UTR / Ref number if visible, clean of spaces/dashes)
- 'amount' (number, exact numeric amount paid in INR, e.g. 40)
- 'confidence' (string, 'high' if screenshot clearly shows a completed/successful payment status and amount & ID are readable; 'low' if payment is pending/failed or illegible)
- 'reasoning' (string, brief explanation of extracted details)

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

function extractCandidateIds(ocr: OCRResult): string[] {
  const ids: string[] = [];
  if (ocr.upiRefNo) ids.push(ocr.upiRefNo);
  if (ocr.transactionId) ids.push(ocr.transactionId);

  const cleaned = ids
    .map((id) => id.trim().replace(/[\s-]/g, ""))
    .filter((id) => id.length >= 4);

  return Array.from(new Set(cleaned));
}

function normalizeId(id: string): string {
  return id
    .toLowerCase()
    .replace(/[\s-]/g, "")
    .replace(/o/g, "0")
    .replace(/[il]/g, "1")
    .replace(/s/g, "5")
    .replace(/z/g, "2")
    .replace(/b/g, "8")
    .replace(/g/g, "6");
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
async function checkEmailConfirmation(candidateIds: string[], amount: number): Promise<boolean> {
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
      console.log(`Searching emails for candidate IDs: [${candidateIds.join(", ")}], Amount: ₹${amount}`);

      let searchResults: number[] = [];
      try {
        searchResults = (await client.search({
          or: [
            { from: "no-reply@famapp.in" },
            { from: "no-reply@fampay.in" },
            { from: "famapp.in" },
            { from: "fampay.in" }
          ]
        })) || [];
      } catch (e) {
        searchResults = (await client.search({ from: "no-reply@famapp.in" })) || [];
      }

      if (!searchResults || searchResults.length === 0) {
        console.log("No specific FamApp sender match. Searching recent 30 inbox messages...");
        const status = await client.status("INBOX", { messages: true });
        const totalMsgs = status.messages || 0;
        if (totalMsgs > 0) {
          const start = Math.max(1, totalMsgs - 30);
          searchResults = Array.from({ length: totalMsgs - start + 1 }, (_, i) => start + i);
        }
      }

      console.log(`Found ${searchResults.length} emails to inspect.`);

      // Take last 30 emails (newest first)
      const latestEmails = searchResults.slice(-30).reverse();

      for (const uid of latestEmails) {
        const msg = await client.fetchOne(uid, { source: true });
        if (msg && msg.source) {
          const parsed = await simpleParser(msg.source);
          const bodyText = (parsed.text || parsed.html || "").toLowerCase();
          const subject = (parsed.subject || "").toLowerCase();
          const rawEmailText = `${subject}\n${bodyText}`;

          // Check if amount matches
          const matchesAmount = matchAmountInText(rawEmailText, amount);
          if (!matchesAmount) continue;

          const digitsOnlyEmail = rawEmailText.replace(/\D/g, "");

          for (const rawId of candidateIds) {
            const cleanId = rawId.toLowerCase().trim();
            const digitsOnlyId = cleanId.replace(/\D/g, "");

            // 1. Exact case-insensitive substring match
            if (rawEmailText.includes(cleanId)) {
              console.log(`Email MATCHED raw ID "${cleanId}"! Subject: "${parsed.subject}", UID: ${uid}`);
              return true;
            }

            // 2. Numeric UTR match for any digit sequence length >= 5 (handles formatting spaces in email text)
            if (digitsOnlyId.length >= 5 && digitsOnlyEmail.includes(digitsOnlyId)) {
              console.log(`Email MATCHED numeric UTR "${digitsOnlyId}"! Subject: "${parsed.subject}", UID: ${uid}`);
              return true;
            }

            // 3. Typo-normalized string match
            const normId = normalizeId(cleanId);
            const normEmail = normalizeId(rawEmailText);
            if (normId.length >= 4 && normEmail.includes(normId)) {
              console.log(`Email MATCHED normalized ID "${normId}"! Subject: "${parsed.subject}", UID: ${uid}`);
              return true;
            }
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
    const candidateIds = extractCandidateIds(ocrResult);

    const primaryTxId = (upiRefNo && upiRefNo.length >= 5)
      ? upiRefNo
      : (transactionId || upiRefNo || candidateIds[0] || "");

    // Save extracted transaction ID to database so admins can see it even if email check fails
    if (primaryTxId) {
      await supabase
        .from("tournament_teams")
        .update({ transaction_id: primaryTxId })
        .eq("id", teamId);
    }

    // Check if the amount matches the tournament entry fee (or net fee for free slot claim)
    const expectedAmount = (team.has_free_slot && typeof team.net_fee === "number" && team.net_fee >= 0)
      ? team.net_fee
      : tournament.entry_fee;
    const matchesAmount = Math.abs(amount - expectedAmount) < 1;

    if (confidence !== "high" || candidateIds.length === 0 || !matchesAmount) {
      let failReason = "We can't see the transaction ID in the image. For that reason, an admin will manually verify it. Your team status will be verified before 1 hour.";
      let shortReason = "OCR confidence low or transaction ID missing";
      if (candidateIds.length > 0 && !matchesAmount) {
        failReason = `Extracted amount (₹${amount}) does not match tournament entry fee (₹${expectedAmount}). Queued for manual approval.`;
        shortReason = `Extracted amount (₹${amount}) mismatch (expected ₹${expectedAmount})`;
      }
      await handlePaymentNotification(teamId, "pending", { reason: shortReason });
      return NextResponse.json({
        success: true,
        status: "pending",
        reason: failReason,
        extractedDetails: { transactionId: primaryTxId, amount, upiRefNo },
      });
    }

    // 4. Step 2: Query IMAP for FamPay payment email confirmation
    const emailMatched = await checkEmailConfirmation(candidateIds, amount);

    if (!emailMatched) {
      await handlePaymentNotification(teamId, "pending", { reason: "Email confirmation not found in inbox" });
      return NextResponse.json({
        success: true,
        status: "pending",
        reason: "Email confirmation not found in inbox yet. We will verify it manually.",
        extractedDetails: { transactionId: primaryTxId, amount },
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
    let { error: updateError } = await supabase
      .from("tournament_teams")
      .update({
        payment_status: "verified",
        registration_id: finalRegId,
        room_slot: roomSlot,
        transaction_id: primaryTxId,
        verified_by: "AI (Gemini)",
      })
      .eq("id", teamId);

    if (updateError && updateError.message?.includes("verified_by")) {
      // Fallback if verified_by column doesn't exist in DB schema yet
      const fallbackRes = await supabase
        .from("tournament_teams")
        .update({
          payment_status: "verified",
          registration_id: finalRegId,
          room_slot: roomSlot,
          transaction_id: primaryTxId ? `${primaryTxId} (AI Verified)` : primaryTxId,
        })
        .eq("id", teamId);
      updateError = fallbackRes.error;
    }

    if (updateError) {
      console.error("Failed to update verified team in DB:", updateError);
      await handlePaymentNotification(teamId, "pending", { reason: "Failed to save verified status" });
      return NextResponse.json({
        success: true,
        status: "pending",
        reason: "Auto-matched, but failed to save status. Queued for manual approval.",
        extractedDetails: { transactionId: primaryTxId, amount },
      });
    }

    await handlePaymentNotification(teamId, "verified");
    return NextResponse.json({
      success: true,
      status: "verified",
      registrationId: finalRegId,
      roomSlot: roomSlot,
      extractedDetails: { transactionId: primaryTxId, amount },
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
