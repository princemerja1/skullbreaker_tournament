import { NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export const maxDuration = 60; // Allow Vercel function to run up to 60s for IMAP and OCR operations

interface OCRResult {
  transactionId: string;
  upiRefNo?: string;
  amount: number;
  confidence: "high" | "low";
  reasoning: string;
}

// Fallback list of Gemini Vision models to ensure 100% uptime and resilience against preview model deprecations
const GEMINI_MODELS = [
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "gemini-2.5-flash",
];

// Helper to run OCR on screenshot URL using Gemini API with multi-model fallback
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
    const mimeType = imgResponse.headers.get("content-type") || "image/jpeg";

    // 2. Prepare comprehensive Prompt for Indian UPI / Bank receipts
    const prompt = `Analyze this payment receipt or payment screenshot from UPI / PhonePe / Google Pay / Paytm / BHIM / Cred / FamPay / Navi / Bank App.

Extract:
1. The 12-digit UPI transaction reference number / UTR / Ref No / RRN (digits or alphanumeric, e.g. "412345678901", "319785313142", "FMPIB6186817940"). Usually labeled as "UPI Ref No", "UTR", "UPI transaction ID", "Google transaction ID", "Ref No", or "RRN".
2. The primary App or Bank Transaction ID (e.g. "T240831123456", "CICAgJjJ7oyCEA", "FPX12345").
3. The exact amount paid in Rupees (INR).
4. Status: Check if the payment status is explicitly "Paid", "Success", "Completed", "Payment Successful", "Transfer Successful".

Return ONLY a valid JSON object with these exact keys:
- 'transactionId' (string, primary transaction ID or UPI reference, digits and letters only)
- 'upiRefNo' (string, optional, the 12-digit UPI UTR / RRN if visible)
- 'amount' (number, exact numeric amount paid in INR, e.g. 200 or 150)
- 'confidence' (string, 'high' if screenshot clearly shows a completed/successful payment status with legible amount and reference ID; 'low' if payment is pending, failed, or blurry)
- 'reasoning' (string, brief explanation of extracted details)

Output raw JSON without markdown code fences.`;

    // Try models sequentially
    for (const model of GEMINI_MODELS) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiApiKey}`;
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
                      data: base64Image,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
            },
          }),
        });

        if (!response.ok) {
          const errText = await response.text();
          console.warn(`Gemini model ${model} returned error:`, errText);
          continue; // Try next model
        }

        const json = await response.json();
        let text = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) continue;

        if (text.startsWith("```")) {
          text = text.replace(/^```[a-zA-Z]*\n/, "").replace(/\n```$/, "").trim();
        }

        const parsed = JSON.parse(text) as OCRResult;
        if (parsed && (parsed.transactionId || parsed.upiRefNo)) {
          return parsed;
        }
      } catch (modelErr) {
        console.warn(`Error trying Gemini model ${model}:`, modelErr);
      }
    }

    return null;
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

// Helper to look up confirmation email from UPI/Bank in Gmail inbox
async function checkEmailConfirmation(candidateIds: string[], amount: number): Promise<boolean> {
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;

  if (!emailUser || !emailPass) {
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
      const status = await client.status("INBOX", { messages: true });
      const totalMsgs = status.messages || 0;
      let searchResults: number[] = [];
      if (totalMsgs > 0) {
        const start = Math.max(1, totalMsgs - 40);
        searchResults = Array.from({ length: totalMsgs - start + 1 }, (_, i) => start + i);
      }

      // Inspect latest 30 emails (newest first)
      const latestEmails = searchResults.slice(-30).reverse();

      for (const uid of latestEmails) {
        const msg = await client.fetchOne(uid, { source: true });
        if (msg && msg.source) {
          const parsed = await simpleParser(msg.source);
          const bodyText = (parsed.text || parsed.html || "").toLowerCase();
          const subject = (parsed.subject || "").toLowerCase();
          const rawEmailText = `${subject}\n${bodyText}`;

          const matchesAmount = matchAmountInText(rawEmailText, amount);
          if (!matchesAmount) continue;

          const digitsOnlyEmail = rawEmailText.replace(/\D/g, "");

          for (const rawId of candidateIds) {
            const cleanId = rawId.toLowerCase().trim();
            const digitsOnlyId = cleanId.replace(/\D/g, "");

            // 1. Substring match
            if (rawEmailText.includes(cleanId)) {
              return true;
            }

            // 2. Numeric UTR match
            if (digitsOnlyId.length >= 5 && digitsOnlyEmail.includes(digitsOnlyId)) {
              return true;
            }

            // 3. Typo-normalized string match
            const normId = normalizeId(cleanId);
            const normEmail = normalizeId(rawEmailText);
            if (normId.length >= 4 && normEmail.includes(normId)) {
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
    try {
      await client.logout();
    } catch (_) {}
  }

  return false;
}

export async function POST(request: Request) {
  try {
    const { teamId } = await request.json();

    if (!teamId || typeof teamId !== "string") {
      return NextResponse.json({ error: "Invalid or missing teamId" }, { status: 400 });
    }

    // Authenticate caller
    const userClient = await createClient();
    const { data: { user: currentUser } } = await userClient.auth.getUser();

    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized: Please log in." }, { status: 401 });
    }

    const supabase = createServiceClient();

    // 1. Fetch team and related tournament details
    const { data: team, error: teamError } = await supabase
      .from("tournament_teams")
      .select("*")
      .eq("id", teamId)
      .single();

    if (teamError || !team) {
      console.error("verify-payment: Team registration not found:", teamError);
      return NextResponse.json({ error: "Team registration not found" }, { status: 404 });
    }

    const { data: tournament, error: tourneyError } = await supabase
      .from("tournaments")
      .select("*")
      .eq("id", team.tournament_id)
      .single();

    if (tourneyError || !tournament) {
      console.error("verify-payment: Tournament details not found:", tourneyError);
      return NextResponse.json({ error: "Tournament details not found" }, { status: 404 });
    }

    // Authorize: Caller must be the team owner or an admin
    const isTeamOwner = team.user_id && team.user_id === currentUser.id;
    if (!isTeamOwner) {
      const [{ data: superAdminRole }, { data: orgRoles }] = await Promise.all([
        supabase.from("admin_roles").select("role").eq("user_id", currentUser.id).maybeSingle(),
        tournament.org_id
          ? supabase.from("org_admin_roles").select("role").eq("user_id", currentUser.id).eq("org_id", tournament.org_id).maybeSingle()
          : Promise.resolve({ data: null }),
      ]);
      const isAdmin = !!superAdminRole || !!orgRoles;
      if (!isAdmin) {
        return NextResponse.json(
          { error: "Forbidden: You do not have permission to verify this team." },
          { status: 403 }
        );
      }
    }

    // Check if auto-verification is explicitly disabled for this tournament
    if (tournament.auto_verify === false) {
      await handlePaymentNotification(teamId, "pending", { autoVerifyDisabled: true });
      return NextResponse.json({
        success: true,
        status: "pending",
        reason: "Auto-verification is disabled for this tournament. Queued for organizer review.",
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

    // 3. Run Multi-Model AI OCR on payment screenshot
    console.log(`Running OCR on screenshot for team ${team.team_name}: ${team.payment_screenshot_url}`);
    const ocrResult = await runOcrOnScreenshot(team.payment_screenshot_url);

    if (!ocrResult) {
      await handlePaymentNotification(teamId, "pending", { reason: "OCR model could not extract details" });
      return NextResponse.json({
        success: true,
        status: "pending",
        reason: "We couldn't clearly read the transaction reference in the receipt. An admin will review it shortly.",
      });
    }

    console.log("OCR Extracted Details:", ocrResult);

    const { transactionId, upiRefNo, amount, confidence } = ocrResult;
    const candidateIds = extractCandidateIds(ocrResult);

    const primaryTxId = (upiRefNo && upiRefNo.length >= 5)
      ? upiRefNo
      : (transactionId || upiRefNo || candidateIds[0] || "");

    // Save extracted transaction ID to database immediately
    if (primaryTxId) {
      await supabase
        .from("tournament_teams")
        .update({ transaction_id: primaryTxId })
        .eq("id", teamId);
    }

    // Check expected amount
    const expectedAmount = (team.has_free_slot && typeof team.net_fee === "number" && team.net_fee >= 0)
      ? team.net_fee
      : tournament.entry_fee;

    const matchesAmount = expectedAmount === 0 || Math.abs(amount - expectedAmount) < 1;

    // Check for Duplicate Transaction ID / UTR fraud across verified teams
    if (primaryTxId && primaryTxId.length >= 6) {
      const { data: duplicateTeam } = await supabase
        .from("tournament_teams")
        .select("id, team_name")
        .eq("tournament_id", tournament.id)
        .eq("payment_status", "verified")
        .eq("transaction_id", primaryTxId)
        .neq("id", teamId)
        .maybeSingle();

      if (duplicateTeam) {
        const dupReason = `Duplicate UTR "${primaryTxId}" already used by team "${duplicateTeam.team_name}".`;
        await handlePaymentNotification(teamId, "pending", { reason: dupReason });
        return NextResponse.json({
          success: true,
          status: "pending",
          reason: "This transaction reference has already been verified for another registration. Queued for manual fraud review.",
          extractedDetails: { transactionId: primaryTxId, amount, upiRefNo },
        });
      }
    }

    if (confidence !== "high" || candidateIds.length === 0 || !matchesAmount) {
      let failReason = "Could not clearly confirm payment amount or transaction ID from screenshot.";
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

    // 4. Check IMAP Email Confirmation if credentials are configured
    let emailMatched = false;
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      emailMatched = await checkEmailConfirmation(candidateIds, amount);
    }

    // If auto_verify is true and we have high confidence with matching amount & valid UTR (or email matched):
    const isAutoApproved = emailMatched || (confidence === "high" && matchesAmount && primaryTxId.length >= 6);

    if (!isAutoApproved) {
      await handlePaymentNotification(teamId, "pending", { reason: "Queued for manual verification" });
      return NextResponse.json({
        success: true,
        status: "pending",
        reason: "Payment submitted. An organizer will confirm your slot shortly.",
        extractedDetails: { transactionId: primaryTxId, amount },
      });
    }

    // 5. Match confirmed! Auto-verify the team
    console.log("Auto-approval confirmed for team:", team.team_name);

    let roomSlot = team.room_slot;
    let finalRegId = team.registration_id;

    // Generate Final Registration ID if it's currently pending
    const isPendingReg = !team.registration_id || team.registration_id.toUpperCase().includes("PENDING");
    if (isPendingReg) {
      const seq = tournament.registration_seq || 0;
      const newSeq = seq + 1;
      finalRegId = `${tournament.slug.toUpperCase()}-${newSeq.toString().padStart(4, "0")}`;

      await supabase
        .from("tournaments")
        .update({ registration_seq: newSeq })
        .eq("id", tournament.id);
    }

    // Allocate room slot for BGMI (starts at 5) or Free Fire (starts at 1) if not already set.
    // In multi-stage / qualifier tournaments, room slots are group-specific seeds assigned during Group Draw, NOT upon registration.
    const isBgmiOrFF = tournament.game?.toLowerCase()?.includes("bgmi") || tournament.game?.toLowerCase()?.includes("free fire");
    if (isBgmiOrFF && !roomSlot && !tournament.is_multi_stage) {
      const { data: existingTeams } = await supabase
        .from("tournament_teams")
        .select("room_slot")
        .eq("tournament_id", tournament.id)
        .eq("payment_status", "verified")
        .not("room_slot", "is", null);

      const usedSlots = new Set(existingTeams?.map((t) => t.room_slot) || []);
      let nextSlot = tournament.game?.toLowerCase()?.includes("free fire") ? 1 : 5;
      while (usedSlots.has(nextSlot)) {
        nextSlot++;
      }
      roomSlot = nextSlot;
    }

    const verifiedByTag = emailMatched ? "AI (Gemini + Bank Email)" : "AI (Gemini Vision OCR)";

    // Update team to verified status
    let { error: updateError } = await supabase
      .from("tournament_teams")
      .update({
        payment_status: "verified",
        registration_id: finalRegId,
        room_slot: roomSlot,
        transaction_id: primaryTxId,
        verified_by: verifiedByTag,
      })
      .eq("id", teamId);

    if (updateError && updateError.message?.includes("verified_by")) {
      const fallbackRes = await supabase
        .from("tournament_teams")
        .update({
          payment_status: "verified",
          registration_id: finalRegId,
          room_slot: roomSlot,
          transaction_id: primaryTxId ? `${primaryTxId} (${verifiedByTag})` : primaryTxId,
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
        reason: "Auto-matched, but error updating slot. Queued for organizer review.",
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
    
    // Broadcast real-time status update or logging if required
    console.log(`Payment notification handled for team ${teamId}: ${status} (${details?.reason || "Success"})`);
  } catch (e) {
    console.error("Notification handler error:", e);
  }
}
