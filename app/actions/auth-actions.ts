"use server";

import { createClient, createServiceClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { branding } from "@/config/branding";
import { usernameToAuthEmail, validateUsername } from "@/lib/username-auth";

export async function registerUsernameAccount(usernameInput: string, password: string) {
  const validationError = validateUsername(usernameInput);
  if (validationError) {
    return { success: false, error: validationError };
  }

  if (!password || password.length < 6) {
    return { success: false, error: "Password must be at least 6 characters long." };
  }

  const trimmed = usernameInput.trim();
  const cleanUsername = trimmed.includes("@") ? trimmed.split("@")[0] : trimmed;
  const authEmail = usernameToAuthEmail(trimmed);

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const hasRealServiceRoleKey =
    Boolean(serviceRoleKey) &&
    !serviceRoleKey.includes("placeholder") &&
    !serviceRoleKey.startsWith("sb_publishable_");

  if (hasRealServiceRoleKey) {
    const serviceClient = createServiceClient();
    const { error } = await serviceClient.auth.admin.createUser({
      email: authEmail,
      password,
      email_confirm: true,
      user_metadata: {
        username: cleanUsername,
        full_name: cleanUsername,
        gamer_tag: cleanUsername,
      },
    });

    if (error) {
      if (error.message.toLowerCase().includes("already")) {
        return { success: false, error: "This username is already taken. Please choose another or sign in." };
      }
      return { success: false, error: error.message };
    }

    return {
      success: true,
      autoConfirmed: true,
      authEmail,
      cleanUsername,
    };
  }

  return {
    success: true,
    autoConfirmed: false,
    useClientSignUp: true,
    authEmail,
    cleanUsername,
  };
}

export async function setNewPassword(formData: FormData) {
  const password = formData.get("password") as string;
  const confirmPassword = formData.get("confirm_password") as string;

  if (!password || password.length < 6) {
    throw new Error("Password must be at least 6 characters long.");
  }

  if (password !== confirmPassword) {
    throw new Error("Passwords do not match.");
  }

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error("Unauthorized or session expired. Please click the link again to authenticate.");
  }

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    console.error("Failed to update password:", error);
    throw new Error(error.message || "Failed to update password");
  }

  // Check if user is an org admin to redirect to org admin dashboard
  const serviceClient = createServiceClient();
  const { data: orgRoles } = await serviceClient
    .from("org_admin_roles")
    .select("org_id, organization:organizations(slug)")
    .eq("user_id", user.id);

  if (orgRoles && orgRoles.length > 0) {
    const orgSlug = (orgRoles[0].organization as any)?.slug;
    if (orgSlug) {
      redirect(`/o/${orgSlug}/admin`);
    }
  }

  redirect("/profile");
}

export async function getUserRoleContext() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, isSuperAdmin: false, orgRoles: [] };
  }

  const serviceClient = createServiceClient();
  const [{ data: superAdminRole }, { data: orgRoles }] = await Promise.all([
    serviceClient
      .from("admin_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle(),
    serviceClient
      .from("org_admin_roles")
      .select("org_id, role, organization:organizations(id, name, slug, logo_url)")
      .eq("user_id", user.id),
  ]);

  return {
    user: {
      id: user.id,
      email: user.email,
      user_metadata: user.user_metadata,
    },
    isSuperAdmin: !!superAdminRole,
    orgRoles: (orgRoles || []).map((r: any) => ({
      orgId: r.org_id,
      role: r.role,
      orgSlug: r.organization?.slug || "",
      orgName: r.organization?.name || "Organization",
      orgLogo: r.organization?.logo_url || null,
    })),
  };
}

export async function sendPasswordResetLink(formData: FormData) {
  const email = (formData.get("email") as string)?.trim();
  if (!email || !email.includes("@")) {
    return { success: false, error: "Please enter a valid email address." };
  }

  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_APP_URL || branding.urls.appUrl;

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/set-password`,
  });

  if (error) {
    console.error("Failed to send password reset email:", error);
    return { success: false, error: error.message };
  }

  return { success: true };
}
