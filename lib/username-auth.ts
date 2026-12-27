export const USERNAME_AUTH_DOMAIN = "auth.charusat.ac.in";

/**
 * Validates a username (3-30 chars: letters, digits, underscore, dot, hyphen),
 * while also permitting existing email-based accounts to sign in seamlessly.
 */
export function validateUsername(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return "Username is required.";
  }

  if (trimmed.includes("@")) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(trimmed) ? null : "Please enter a valid username.";
  }

  if (trimmed.length < 3 || trimmed.length > 30) {
    return "Username must be between 3 and 30 characters.";
  }

  if (!/^[a-zA-Z0-9_.-]+$/.test(trimmed)) {
    return "Username can only contain letters, numbers, underscores (_), dots (.), and hyphens (-).";
  }

  return null;
}

/**
 * Maps a plain username deterministically to a Supabase Auth identifier email,
 * or passes through an existing email address unchanged.
 */
export function usernameToAuthEmail(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (trimmed.includes("@")) {
    return trimmed;
  }
  return `${trimmed}@${USERNAME_AUTH_DOMAIN}`;
}

/**
 * Formats a Supabase user's handle cleanly without exposing synthetic @auth.charusat.ac.in emails.
 */
export function formatAccountHandle(email?: string | null, metadata?: Record<string, any> | null): string {
  if (metadata?.username) {
    return `@${metadata.username}`;
  }
  if (!email) {
    return "";
  }
  if (email.toLowerCase().endsWith(`@${USERNAME_AUTH_DOMAIN}`)) {
    return `@${email.slice(0, -(USERNAME_AUTH_DOMAIN.length + 1))}`;
  }
  return email;
}
