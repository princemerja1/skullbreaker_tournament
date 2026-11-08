import { z } from "zod";

const envSchema = z.object({
  // Required Application & Supabase config
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).or(z.literal("")),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).or(z.literal("")),

  // Optional External Integrations
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GROQ_API_KEY: z.string().optional(),
  STEAMGRIDDB_API_KEY: z.string().optional(),
  OCR_API_KEY: z.string().optional(),

  // Optional Branding
  NEXT_PUBLIC_APP_NAME: z.string().optional(),
  NEXT_PUBLIC_SHORT_NAME: z.string().optional(),
  NEXT_PUBLIC_PRIMARY_COLOR: z.string().optional(),
  NEXT_PUBLIC_ACCENT_COLOR: z.string().optional(),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(customEnv?: Record<string, string | undefined>): {
  valid: boolean;
  errors: string[];
} {
  const target = customEnv || process.env;
  const result = envSchema.safeParse(target);

  if (!result.success) {
    return {
      valid: false,
      errors: result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
    };
  }

  return { valid: true, errors: [] };
}

