"use server";

import { createClient, createServiceClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { DealStatus, OrgRole } from "@/types/org";

async function verifySuperAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized: Not logged in");
  }

  const serviceClient = createServiceClient();
  const { data: adminRole } = await serviceClient
    .from("admin_roles")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (!adminRole) {
    throw new Error("Unauthorized: SuperAdmin role required");
  }

  return user;
}

async function findUserByEmail(email: string) {
  const serviceClient = createServiceClient();
  const searchEmail = email.trim().toLowerCase();
  let page = 1;
  const perPage = 1000;

  while (true) {
    const { data, error } = await serviceClient.auth.admin.listUsers({ page, perPage });
    if (error || !data || !data.users || data.users.length === 0) {
      break;
    }

    const found = data.users.find(u => u.email?.toLowerCase() === searchEmail);
    if (found) return found;

    if (data.users.length < perPage) {
      break;
    }
    page++;
  }

  return null;
}

export async function createOrgDeal(formData: FormData) {
  const currentUser = await verifySuperAdmin();
  const serviceClient = createServiceClient();

  const name = (formData.get("name") as string || "").trim();
  let slug = (formData.get("slug") as string || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
  const contactEmail = (formData.get("contact_email") as string || "").trim();
  const contactPhone = (formData.get("contact_phone") as string || "").trim();
  const ownerEmail = (formData.get("owner_email") as string || "").trim();
  const tagline = (formData.get("tagline") as string || "").trim();
  const dealNotes = (formData.get("deal_notes") as string || "").trim();

  const billingCycle = (formData.get("billing_cycle") as string || "free").trim();
  const commissionRate = parseFloat(formData.get("commission_rate") as string || "0");
  const maxTournaments = parseInt(formData.get("max_tournaments") as string || "10", 10);
  const maxTeamsPerTournament = parseInt(formData.get("max_teams_per_tournament") as string || "100", 10);
  const obsOverlays = formData.get("obs_overlays") === "true";

  if (!name || !slug) {
    throw new Error("Organization name and slug are required.");
  }

  // Check if slug is already taken
  const { data: existing } = await serviceClient
    .from("organizations")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (existing) {
    throw new Error(`Slug "${slug}" is already taken. Please choose another.`);
  }

  const initialFeatures = {
    obs_overlays: obsOverlays,
    custom_branding: true,
    live_streaming: true,
    ban_system: true,
    custom_domain: false,
    max_tournaments: isNaN(maxTournaments) ? 10 : maxTournaments,
    max_teams_per_tournament: isNaN(maxTeamsPerTournament) ? 100 : maxTeamsPerTournament,
  };

  // 1. Create Organization in pending state
  const { data: org, error: orgError } = await serviceClient
    .from("organizations")
    .insert([{
      name,
      slug,
      contact_email: contactEmail || null,
      contact_phone: contactPhone || null,
      tagline: tagline || null,
      deal_notes: dealNotes || null,
      deal_status: "pending",
      billing_cycle: billingCycle,
      commission_rate: isNaN(commissionRate) ? 0 : commissionRate,
      features: initialFeatures,
      created_by: currentUser.id,
    }])
    .select()
    .single();

  if (orgError || !org) {
    console.error("Failed to create org deal:", orgError);
    throw new Error("Failed to create organization deal.");
  }

  // 2. If owner email provided, find user in auth and add as org_owner
  if (ownerEmail) {
    const ownerUser = await findUserByEmail(ownerEmail);
    if (ownerUser) {
      await serviceClient.from("org_admin_roles").insert([{
        org_id: org.id,
        user_id: ownerUser.id,
        role: "org_owner",
        invited_by: currentUser.id,
      }]);
    }
  }

  revalidatePath("/admin/deals");
  redirect(`/admin/deals/${org.id}`);
}

export async function updateOrgDealStatus(orgId: string, status: DealStatus) {
  const superAdmin = await verifySuperAdmin();
  const serviceClient = createServiceClient();

  const { error } = await serviceClient
    .from("organizations")
    .update({ deal_status: status, updated_at: new Date().toISOString() })
    .eq("id", orgId);

  if (error) {
    console.error("Failed to update org deal status:", error);
    throw new Error("Failed to update deal status.");
  }

  // When activating a deal, auto-assign the org's contact_email as org_owner
  if (status === "active") {
    const { data: org } = await serviceClient
      .from("organizations")
      .select("contact_email, slug")
      .eq("id", orgId)
      .single();

    if (org?.contact_email) {
      const ownerUser = await findUserByEmail(org.contact_email);
      if (ownerUser) {
        // Check if any owner already exists for this org
        const { data: existingOwners } = await serviceClient
          .from("org_admin_roles")
          .select("id")
          .eq("org_id", orgId)
          .eq("role", "org_owner");

        if (!existingOwners || existingOwners.length === 0) {
          await serviceClient.from("org_admin_roles").upsert([{
            org_id: orgId,
            user_id: ownerUser.id,
            role: "org_owner",
            invited_by: superAdmin.id,
          }], { onConflict: "org_id,user_id" });
        }
      }
    }
  }

  revalidatePath("/admin/deals");
  revalidatePath(`/admin/deals/${orgId}`);
}

export async function updateOrgDealDetails(formData: FormData) {
  await verifySuperAdmin();
  const serviceClient = createServiceClient();

  const orgId = formData.get("org_id") as string;
  const name = (formData.get("name") as string || "").trim();
  const tagline = (formData.get("tagline") as string || "").trim();
  const contactEmail = (formData.get("contact_email") as string || "").trim();
  const contactPhone = (formData.get("contact_phone") as string || "").trim();
  const paymentUpiId = (formData.get("payment_upi_id") as string || "").trim();
  const dealNotes = (formData.get("deal_notes") as string || "").trim();
  const obsOverlays = formData.get("obs_overlays") === "on" || formData.get("obs_overlays") === "true";

  // Get current org details
  const { data: currentOrg } = await serviceClient
    .from("organizations")
    .select("logo_url, slug, features")
    .eq("id", orgId)
    .single();

  let logoUrl = currentOrg?.logo_url;
  const logoFile = formData.get("logo_file");
  if (logoFile instanceof File && logoFile.size > 0) {
    const { uploadTeamLogo } = await import("@/lib/registration");
    const uploadRes = await uploadTeamLogo(logoFile, `orgs/${orgId}`);
    if (!("error" in uploadRes)) {
      logoUrl = uploadRes.url;
    }
  }

  const currentFeatures = (currentOrg?.features as Record<string, any>) || {};
  const updatedFeatures = {
    ...currentFeatures,
    obs_overlays: obsOverlays
  };

  const updatePayload: Record<string, any> = {
    name,
    tagline: tagline || null,
    contact_email: contactEmail || null,
    contact_phone: contactPhone || null,
    deal_notes: dealNotes || null,
    features: updatedFeatures,
    logo_url: logoUrl,
    updated_at: new Date().toISOString(),
  };

  if (paymentUpiId) {
    updatePayload.payment_upi_id = paymentUpiId;
  }

  let { error } = await serviceClient
    .from("organizations")
    .update(updatePayload)
    .eq("id", orgId);

  if (error && (error.message?.includes("payment_upi_id") || error.code === "PGRST204")) {
    delete updatePayload.payment_upi_id;
    const retry = await serviceClient
      .from("organizations")
      .update(updatePayload)
      .eq("id", orgId);
    error = retry.error;
  }

  if (error) {
    console.error("Failed to update org deal details:", error);
    throw new Error(`Failed to update deal details: ${error.message || JSON.stringify(error)}`);
  }

  if (currentOrg?.slug) {
    revalidatePath(`/o/${currentOrg.slug}`);
    revalidatePath(`/o/${currentOrg.slug}/admin`);
  }
  revalidatePath("/admin/deals");
  revalidatePath(`/admin/deals/${orgId}`);
}

export async function addOrgAdminUser(orgId: string, email: string, role: OrgRole = "org_admin") {
  const currentUser = await verifySuperAdmin();
  const serviceClient = createServiceClient();

  const targetUser = await findUserByEmail(email);
  if (!targetUser) {
    throw new Error(`User with email "${email}" not found. Please ask them to sign up on CHARUSAT SPOURAL first.`);
  }

  const { error: insertError } = await serviceClient
    .from("org_admin_roles")
    .upsert([{
      org_id: orgId,
      user_id: targetUser.id,
      role: role,
      invited_by: currentUser.id,
    }], { onConflict: "org_id,user_id" });

  if (insertError) {
    console.error("Failed to add org admin user:", insertError);
    throw new Error("Failed to add admin user to organization.");
  }

  revalidatePath(`/admin/deals/${orgId}`);
}

export async function removeOrgAdminUser(roleId: string, orgId: string) {
  await verifySuperAdmin();
  const serviceClient = createServiceClient();

  const { error } = await serviceClient
    .from("org_admin_roles")
    .delete()
    .eq("id", roleId);

  if (error) {
    console.error("Failed to remove org admin user:", error);
    throw new Error("Failed to remove admin user.");
  }

  revalidatePath(`/admin/deals/${orgId}`);
}

export async function generateOrgAdminResetLink(orgId: string, email: string) {
  await verifySuperAdmin();
  const serviceClient = createServiceClient();

  const { data: org } = await serviceClient
    .from("organizations")
    .select("slug")
    .eq("id", orgId)
    .single();

  const orgSlug = org?.slug || "test";
  const isProd = process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production";
  const domain = isProd ? `${orgSlug}.charusat.ac.in` : `${orgSlug}.localhost:3000`;
  const protocol = isProd ? "https" : "http";
  // Direct clean URL path without query params so Supabase Auth matches exact wildcard domain
  const redirectTo = `${protocol}://${domain}/set-password`;

  const { data, error } = await serviceClient.auth.admin.generateLink({
    type: "recovery",
    email: email.trim().toLowerCase(),
    options: {
      redirectTo
    }
  });

  if (error || !data?.properties?.action_link) {
    console.error("Failed to generate password reset link:", error);
    throw new Error(error?.message || "Failed to generate reset link");
  }

  return data.properties.action_link;
}

export async function updateOrgQuotasAndFeatures(formData: FormData) {
  const superAdmin = await verifySuperAdmin();
  const serviceClient = createServiceClient();

  const orgId = formData.get("org_id") as string;
  const maxTournaments = parseInt(formData.get("max_tournaments") as string || "10", 10);
  const maxTeamsPerTournament = parseInt(formData.get("max_teams_per_tournament") as string || "100", 10);
  const obsOverlays = formData.get("obs_overlays") === "true";
  const customBranding = formData.get("custom_branding") === "true";
  const liveStreaming = formData.get("live_streaming") === "true";
  const banSystem = formData.get("ban_system") === "true";
  const customDomain = formData.get("custom_domain") === "true";

  const dealExpiresAt = (formData.get("deal_expires_at") as string || "").trim();
  const commissionRate = parseFloat(formData.get("commission_rate") as string || "0");
  const billingCycle = (formData.get("billing_cycle") as string || "free").trim();

  const { data: currentOrg } = await serviceClient
    .from("organizations")
    .select("slug, features")
    .eq("id", orgId)
    .single();

  const currentFeatures = (currentOrg?.features as Record<string, any>) || {};
  const updatedFeatures = {
    ...currentFeatures,
    max_tournaments: isNaN(maxTournaments) ? 10 : maxTournaments,
    max_teams_per_tournament: isNaN(maxTeamsPerTournament) ? 100 : maxTeamsPerTournament,
    obs_overlays: obsOverlays,
    custom_branding: customBranding,
    live_streaming: liveStreaming,
    ban_system: banSystem,
    custom_domain: customDomain,
  };

  const updatePayload: Record<string, any> = {
    features: updatedFeatures,
    commission_rate: isNaN(commissionRate) ? 0 : commissionRate,
    billing_cycle: billingCycle,
    deal_expires_at: dealExpiresAt ? new Date(dealExpiresAt).toISOString() : null,
    updated_at: new Date().toISOString(),
  };

  const { error } = await serviceClient
    .from("organizations")
    .update(updatePayload)
    .eq("id", orgId);

  if (error) {
    console.error("Failed to update org quotas and features:", error);
    throw new Error(`Failed to update settings: ${error.message}`);
  }

  // Audit log
  try {
    const { logOrgAudit } = await import("@/lib/org-audit");
    await logOrgAudit(orgId, superAdmin.id, "superadmin_quota_features_updated", {
      features: updatedFeatures,
      commission_rate: commissionRate,
      billing_cycle: billingCycle,
    });
  } catch (e) {
    console.error("Audit log error:", e);
  }

  if (currentOrg?.slug) {
    revalidatePath(`/o/${currentOrg.slug}`);
    revalidatePath(`/o/${currentOrg.slug}/admin`);
  }
  revalidatePath("/admin/deals");
  revalidatePath(`/admin/deals/${orgId}`);
}

export async function deleteOrganizationPermanently(orgId: string) {
  await verifySuperAdmin();
  const serviceClient = createServiceClient();

  const { data: org } = await serviceClient
    .from("organizations")
    .select("id, name, slug")
    .eq("id", orgId)
    .single();

  if (!org) throw new Error("Organization not found.");

  // Unlink tournaments associated with this org
  await serviceClient
    .from("tournaments")
    .update({ org_id: null })
    .eq("org_id", orgId);

  // Cascade delete dependent child records
  await serviceClient.from("org_credit_transactions").delete().eq("org_id", orgId);
  await serviceClient.from("org_wallets").delete().eq("org_id", orgId);
  await serviceClient.from("org_admin_roles").delete().eq("org_id", orgId);
  await serviceClient.from("org_policies").delete().eq("org_id", orgId);
  await serviceClient.from("org_audit_log").delete().eq("org_id", orgId);

  // Delete the organization itself
  const { error: delError } = await serviceClient
    .from("organizations")
    .delete()
    .eq("id", orgId);

  if (delError) {
    console.error("Failed to delete organization:", delError);
    throw new Error(`Failed to delete organization: ${delError.message}`);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/deals");
  revalidatePath("/org");
  revalidatePath("/org/status");

  return { success: true };
}

export async function archiveOrDeleteOrg(formData: FormData) {
  const superAdmin = await verifySuperAdmin();
  const serviceClient = createServiceClient();

  const orgId = formData.get("org_id") as string;
  const action = formData.get("action") as "archive" | "unarchive" | "delete";

  const { data: org } = await serviceClient
    .from("organizations")
    .select("id, name, slug")
    .eq("id", orgId)
    .single();

  if (!org) throw new Error("Organization not found.");

  if (action === "archive") {
    await serviceClient
      .from("organizations")
      .update({ is_archived: true, deal_status: "suspended", updated_at: new Date().toISOString() })
      .eq("id", orgId);
    
    revalidatePath("/admin/deals");
    revalidatePath(`/admin/deals/${orgId}`);
  } else if (action === "unarchive") {
    await serviceClient
      .from("organizations")
      .update({ is_archived: false, deal_status: "active", updated_at: new Date().toISOString() })
      .eq("id", orgId);
    
    revalidatePath("/admin/deals");
    revalidatePath(`/admin/deals/${orgId}`);
  } else if (action === "delete") {
    await deleteOrganizationPermanently(orgId);
    return { success: true, action: "delete" };
  }
  return { success: true, action };
}

export async function reassignTournamentOrg(formData: FormData) {
  await verifySuperAdmin();
  const serviceClient = createServiceClient();

  const tournamentId = formData.get("tournament_id") as string;
  const targetOrgId = (formData.get("target_org_id") as string || "").trim() || null;

  const { error } = await serviceClient
    .from("tournaments")
    .update({ org_id: targetOrgId, updated_at: new Date().toISOString() })
    .eq("id", tournamentId);

  if (error) {
    console.error("Failed to reassign tournament:", error);
    throw new Error(`Failed to reassign tournament: ${error.message}`);
  }

  revalidatePath("/admin/tournaments");
  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/admin/deals");
}


