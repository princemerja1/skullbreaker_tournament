"use server";

import { createClient, createServiceClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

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
