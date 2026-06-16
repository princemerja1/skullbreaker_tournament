"use server";

import { createServiceClient } from "@/lib/supabase/server";

export async function submitContactMessage(formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const subject = formData.get("subject") as string;
  const message = formData.get("message") as string;

  if (!name || !email || !subject || !message) {
    return { error: "All fields are required" };
  }

  const supabase = createServiceClient();
  
  const { error } = await supabase
    .from("contact_messages")
    .insert([{ name, email, subject, message }]);

  if (error) {
    console.error("Failed to submit contact message:", error);
    return { error: "Failed to submit message. Please try again." };
  }

  return { success: true };
}
