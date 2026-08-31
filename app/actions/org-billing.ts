"use server";

import { createClient, createServiceClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { getOrgAdminContext } from "@/lib/org-guard";
import { logOrgAudit } from "@/lib/org-audit";

async function verifySuperAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized: Not logged in");

  const serviceClient = createServiceClient();
  const { data: adminRole } = await serviceClient
    .from("admin_roles")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!adminRole) throw new Error("Unauthorized: SuperAdmin role required");
  return user;
}

/**
 * Public self-service organization deal application from org.skullbreaker.in
 */
export async function applyForOrgDeal(formData: FormData) {
  const serviceClient = createServiceClient();

  const name = (formData.get("name") as string || "").trim();
  let slug = (formData.get("slug") as string || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
  const contactEmail = (formData.get("contact_email") as string || "").trim();
  const contactPhone = (formData.get("contact_phone") as string || "").trim();
  const planId = (formData.get("plan_id") as string || "pro_pack").trim();
  const gameFocus = (formData.get("game_focus") as string || "").trim();
  const customNotes = (formData.get("custom_notes") as string || "").trim();

  if (!name || !slug || !contactEmail || !contactPhone) {
    throw new Error("All required fields must be filled.");
  }

  // Check if slug is taken
  const { data: existing } = await serviceClient
    .from("organizations")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (existing) {
    throw new Error(`The subdomain "${slug}.skullbreaker.in" is already taken. Please choose another.`);
  }

  // Fetch plan details to set initial feature flags
  const { data: plan } = await serviceClient
    .from("prepaid_plans")
    .select("*")
    .eq("id", planId)
    .maybeSingle();

  const initialFeatures = plan?.features || {
    obs_overlays: true,
    custom_branding: true,
    live_streaming: true,
    ban_system: true,
    max_tournaments: plan?.tournament_credits || 5,
    max_teams_per_tournament: plan?.max_teams_per_tournament || 128,
  };

  const dealNotesText = customNotes
    ? `Applied online via org.skullbreaker.in for plan: ${planId}. Primary focus: ${gameFocus}. Custom Notes: ${customNotes}`
    : `Applied online via org.skullbreaker.in for plan: ${planId}. Primary focus: ${gameFocus}`;

  const { data: org, error } = await serviceClient
    .from("organizations")
    .insert([{
      name,
      slug,
      contact_email: contactEmail,
      contact_phone: contactPhone,
      deal_status: "pending",
      deal_notes: dealNotesText,
      features: initialFeatures,
    }])
    .select()
    .single();

  if (error || !org) {
    console.error("Failed to create org application:", error);
    throw new Error("Failed to submit organization application. Please try again.");
  }

  // Initialize wallet with 1 free starter credit
  await serviceClient.from("org_wallets").insert([{
    org_id: org.id,
    tournament_credits: 1,
    total_credits_purchased: 1,
  }]);

  revalidatePath("/admin");
  revalidatePath("/admin/deals");
  revalidatePath("/org/status");
  return { success: true, orgId: org.id };
}

/**
 * Org Admin submits a Prepaid Top-Up payment request (UTR / screenshot)
 */
export async function submitCreditTopUpRequest(formData: FormData) {
  const orgSlug = formData.get("org_slug") as string;
  const adminCtx = await getOrgAdminContext(orgSlug);

  if (!adminCtx.allowed || !adminCtx.org) {
    throw new Error("Unauthorized: You do not have permission to manage this organization.");
  }

  const serviceClient = createServiceClient();
  const planId = formData.get("plan_id") as string;
  const paymentUtr = (formData.get("payment_utr") as string || "").trim();
  const notes = (formData.get("notes") as string || "").trim();

  if (!paymentUtr) {
    throw new Error("Payment UTR / Transaction ID is required.");
  }

  // Fetch plan details
  const { data: plan } = await serviceClient
    .from("prepaid_plans")
    .select("*")
    .eq("id", planId)
    .single();

  if (!plan) throw new Error("Invalid prepaid plan selected.");

  // Handle optional screenshot upload
  let screenshotUrl: string | null = null;
  const screenshotFile = formData.get("screenshot_file");
  if (screenshotFile instanceof File && screenshotFile.size > 0) {
    const { uploadPaymentScreenshot } = await import("@/lib/registration");
    const uploadRes = await uploadPaymentScreenshot(screenshotFile, `org-topups/${adminCtx.org.id}`);
    if (!("error" in uploadRes)) {
      screenshotUrl = uploadRes.url;
    }
  }

  // Insert pending top-up transaction
  const { data: transaction, error } = await serviceClient
    .from("org_credit_transactions")
    .insert([{
      org_id: adminCtx.org.id,
      type: "topup",
      credits_delta: plan.tournament_credits,
      amount_inr: plan.price_inr,
      plan_id: plan.id,
      payment_utr: paymentUtr,
      payment_screenshot_url: screenshotUrl,
      status: "pending",
      notes: notes || `Purchase request for ${plan.name}`,
      performed_by: adminCtx.user?.id || null,
    }])
    .select()
    .single();

  if (error) {
    console.error("Failed to submit topup:", error);
    throw new Error("Failed to submit topup request.");
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id || null, "topup_requested", {
    plan_id: plan.id,
    credits: plan.tournament_credits,
    amount: plan.price_inr,
    utr: paymentUtr,
  });

  revalidatePath(`/o/${orgSlug}/admin/billing`);
  return { success: true };
}

/**
 * Super Admin verifies & approves or rejects a pending credit top-up request
 */
export async function verifyCreditTopUpRequest(transactionId: string, approved: boolean, rejectionReason?: string) {
  const superAdmin = await verifySuperAdmin();
  const serviceClient = createServiceClient();

  const { data: tx, error: fetchError } = await serviceClient
    .from("org_credit_transactions")
    .select("*, organizations(slug, name)")
    .eq("id", transactionId)
    .single();

  if (fetchError || !tx) {
    throw new Error("Transaction not found.");
  }

  if (tx.status !== "pending") {
    throw new Error(`Transaction is already ${tx.status}.`);
  }

  if (approved) {
    // 1. Mark transaction as completed
    await serviceClient
      .from("org_credit_transactions")
      .update({
        status: "completed",
        notes: tx.notes ? `${tx.notes} (Approved by SuperAdmin)` : "Approved by SuperAdmin",
      })
      .eq("id", transactionId);

    // 2. Credit the organization's wallet
    const { data: currentWallet } = await serviceClient
      .from("org_wallets")
      .select("tournament_credits, total_credits_purchased")
      .eq("org_id", tx.org_id)
      .maybeSingle();

    const currentCredits = currentWallet?.tournament_credits ?? 0;
    const currentPurchased = currentWallet?.total_credits_purchased ?? 0;

    await serviceClient
      .from("org_wallets")
      .upsert({
        org_id: tx.org_id,
        tournament_credits: currentCredits + tx.credits_delta,
        total_credits_purchased: currentPurchased + tx.credits_delta,
        updated_at: new Date().toISOString(),
      }, { onConflict: "org_id" });

  } else {
    // Mark as rejected
    await serviceClient
      .from("org_credit_transactions")
      .update({
        status: "rejected",
        notes: rejectionReason || "Rejected by SuperAdmin: Invalid payment proof",
      })
      .eq("id", transactionId);
  }

  const orgSlug = (tx.organizations as any)?.slug;
  if (orgSlug) {
    revalidatePath(`/o/${orgSlug}/admin/billing`);
    revalidatePath(`/o/${orgSlug}/admin/tournaments/new`);
  }
  revalidatePath(`/admin/deals/${tx.org_id}`);
}

/**
 * Super Admin manually adds or deducts tournament credits
 */
export async function adminManualCreditAdjustment(orgId: string, creditsDelta: number, reason: string) {
  const superAdmin = await verifySuperAdmin();
  const serviceClient = createServiceClient();

  if (!creditsDelta || creditsDelta === 0) {
    throw new Error("Credits delta must be non-zero.");
  }

  // 1. Log manual adjustment transaction
  await serviceClient.from("org_credit_transactions").insert([{
    org_id: orgId,
    type: creditsDelta > 0 ? "admin_grant" : "admin_deduct",
    credits_delta: creditsDelta,
    amount_inr: 0,
    status: "completed",
    notes: reason || "Manual SuperAdmin adjustment",
    performed_by: superAdmin.id,
  }]);

  // 2. Update wallet
  const { data: wallet } = await serviceClient
    .from("org_wallets")
    .select("tournament_credits, total_credits_purchased")
    .eq("org_id", orgId)
    .maybeSingle();

  const currentCredits = wallet?.tournament_credits ?? 0;
  const currentPurchased = wallet?.total_credits_purchased ?? 0;
  const newCredits = Math.max(0, currentCredits + creditsDelta);

  await serviceClient.from("org_wallets").upsert({
    org_id: orgId,
    tournament_credits: newCredits,
    total_credits_purchased: creditsDelta > 0 ? currentPurchased + creditsDelta : currentPurchased,
    updated_at: new Date().toISOString(),
  }, { onConflict: "org_id" });

  const { data: org } = await serviceClient.from("organizations").select("slug").eq("id", orgId).single();
  if (org?.slug) {
    revalidatePath(`/o/${org.slug}/admin/billing`);
    revalidatePath(`/o/${org.slug}/admin/tournaments/new`);
  }
  revalidatePath(`/admin/deals/${orgId}`);
}

/**
 * Public lookup for B2B applicants to check deal status by email or slug
 */
export async function checkOrgApplicationStatus(query: string) {
  const serviceClient = createServiceClient();
  const cleaned = (query || "").trim().toLowerCase();

  if (!cleaned) {
    throw new Error("Please enter your organization slug or contact email.");
  }

  const { data: org } = await serviceClient
    .from("organizations")
    .select("name, slug, deal_status, created_at, contact_email")
    .or(`slug.eq.${cleaned},contact_email.ilike.${cleaned}`)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!org) {
    return { found: false, message: `No organization application found for "${query}".` };
  }

  return {
    found: true,
    name: org.name,
    slug: org.slug,
    dealStatus: org.deal_status,
    createdAt: org.created_at,
    contactEmail: org.contact_email,
  };
}

/**
 * Update Organization GST and Legal Billing Profile (Tax invoices)
 */
export async function updateOrgBillingInfo(formData: FormData) {
  const orgSlug = formData.get("org_slug") as string;
  const adminCtx = await getOrgAdminContext(orgSlug);

  if (!adminCtx.allowed || !adminCtx.org) {
    throw new Error("Unauthorized: You do not have permission to manage this organization.");
  }

  const legalName = (formData.get("legal_name") as string || "").trim();
  const buyerGstin = (formData.get("buyer_gstin") as string || "").trim().toUpperCase();
  const billingAddress = (formData.get("billing_address") as string || "").trim();
  const buyerState = (formData.get("buyer_state") as string || "").trim();
  const contactEmail = (formData.get("contact_email") as string || "").trim();
  const contactPhone = (formData.get("contact_phone") as string || "").trim();

  const serviceClient = createServiceClient();

  const currentFeatures = (adminCtx.org.features as Record<string, any>) || {};
  const updatedFeatures = {
    ...currentFeatures,
    billing_info: {
      legal_name: legalName || null,
      buyer_gstin: buyerGstin || null,
      billing_address: billingAddress || null,
      buyer_state: buyerState || null,
    },
  };

  const { error } = await serviceClient
    .from("organizations")
    .update({
      contact_email: contactEmail || adminCtx.org.contact_email,
      contact_phone: contactPhone || adminCtx.org.contact_phone,
      features: updatedFeatures,
      updated_at: new Date().toISOString(),
    })
    .eq("id", adminCtx.org.id);

  if (error) {
    console.error("Failed to update billing info:", error);
    throw new Error("Failed to update billing information.");
  }

  revalidatePath(`/o/${orgSlug}/admin/billing`);
  return { success: true };
}

