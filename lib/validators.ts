import { z } from "zod";

const bgmiIdSchema = z
  .string()
  .min(5, "BGMI ID must be at least 5 characters")
  .max(20, "BGMI ID too long")
  .regex(/^[0-9]+$/, "BGMI ID must be numeric");

const indianPhoneSchema = z
  .string()
  .transform((val) => val.replace(/\s/g, ""))
  .refine(
    (val) => /^(?:\+91|91)?[6-9]\d{9}$/.test(val.replace(/^\+/, "")),
    "Enter a valid Indian WhatsApp number (10 digits)"
  );

const playerSchema = z.object({
  player_name: z.string().min(2, "Name required").max(50),
  bgmi_id: bgmiIdSchema,
});

export const registrationFormSchema = z.object({
  team_name: z
    .string()
    .min(3, "Team name must be at least 3 characters")
    .max(30, "Team name too long")
    .regex(/^[a-zA-Z0-9\s_-]+$/, "Team name: letters, numbers, spaces, _ - only"),
  captain_name: z.string().min(2).max(50),
  captain_bgmi_id: bgmiIdSchema,
  whatsapp: indianPhoneSchema,
  players: z
    .array(playerSchema)
    .length(4, "Exactly 4 main players required"),
  substitute_name: z.string().max(50).optional().or(z.literal("")),
  substitute_bgmi_id: z.string().optional().or(z.literal("")),
}).superRefine((data, ctx) => {
  const hasSubName = !!data.substitute_name?.trim();
  const hasSubId = !!data.substitute_bgmi_id?.trim();
  if (hasSubName !== hasSubId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Provide both substitute name and BGMI ID, or leave both empty",
      path: ["substitute_bgmi_id"],
    });
  }
  if (hasSubId && data.substitute_bgmi_id) {
    const result = bgmiIdSchema.safeParse(data.substitute_bgmi_id);
    if (!result.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: result.error.issues[0]?.message ?? "Invalid substitute BGMI ID",
        path: ["substitute_bgmi_id"],
      });
    }
  }
  if (data.captain_bgmi_id !== data.players[0]?.bgmi_id) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Captain's BGMI ID must exactly match Player 1's BGMI ID",
      path: ["players", 0, "bgmi_id"],
    });
  }

  const allIds = [
    ...data.players.map((p) => p.bgmi_id),
    ...(hasSubId ? [data.substitute_bgmi_id!] : []),
  ];
  const unique = new Set(allIds);
  if (unique.size !== allIds.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Each BGMI ID must be unique within the team",
      path: ["players"],
    });
  }
});

export type RegistrationFormInput = z.infer<typeof registrationFormSchema>;

export const leaderboardUpdateSchema = z.object({
  team_id: z.string().uuid(),
  r1_kills: z.coerce.number().int().min(0).max(999),
  r1_rank: z.coerce.number().int().min(0).max(16),
  r2_kills: z.coerce.number().int().min(0).max(999),
  r2_rank: z.coerce.number().int().min(0).max(16),
  r3_kills: z.coerce.number().int().min(0).max(999),
  r3_rank: z.coerce.number().int().min(0).max(16),
});

export const settingsUpdateSchema = z.object({
  tournament_name: z.string().min(3).max(100),
  entry_fee: z.coerce.number().int().min(0).max(10000),
  max_teams: z.coerce.number().int().min(1).max(256),
  tournament_date: z.string().min(1),
  banner_url: z.string().url().optional().or(z.literal("")),
  tournament_status: z.enum(["open", "closed", "completed"]),
  tournament_started: z.preprocess((value) => value === "on" || value === true, z.boolean()).optional(),
  r1_map: z.string().optional(),
  r2_map: z.string().optional(),
  r3_map: z.string().optional(),
  r1_room_id: z.string().optional(),
  r2_room_id: z.string().optional(),
  r3_room_id: z.string().optional(),
  active_round: z.string().optional(),
});

export const adminLoginSchema = z.object({
  password: z.string().min(1, "Password required"),
});
