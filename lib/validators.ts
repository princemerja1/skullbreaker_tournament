import { z } from "zod";

const indianPhoneSchema = z
  .string()
  .transform((val) => val.replace(/\s/g, ""))
  .refine(
    (val) => /^(?:\+91|91)?[6-9]\d{9}$/.test(val.replace(/^\+/, "")),
    "Enter a valid Indian WhatsApp number (10 digits)"
  );

const playerSchema = z.object({
  player_name: z.string().min(2, "Name required").max(50),
});

export const registrationFormSchema = z.object({
  team_name: z
    .string()
    .min(3, "Team name must be at least 3 characters")
    .max(30, "Team name too long")
    .regex(/^[a-zA-Z0-9\s_-]+$/, "Team name: letters, numbers, spaces, _ - only"),
  captain_name: z.string().min(2).max(50),
  whatsapp: indianPhoneSchema,
  players: z
    .array(playerSchema)
    .length(4, "Exactly 4 main players required"),
  substitute_name: z.string().max(50).optional().or(z.literal("")),
  accepted_rules: z.literal(true),
}).superRefine((data, ctx) => {
  const hasSubName = !!data.substitute_name?.trim();
  if (hasSubName && !data.substitute_name) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Invalid substitute name",
      path: ["substitute_name"],
    });
  }

  // Ensure captain name matches player 1's in-game name
  // if (data.captain_name !== data.players[0]?.player_name) {
  //   ctx.addIssue({
  //     code: z.ZodIssueCode.custom,
  //     message: "IGL name must exactly match Player 1's In-game Name",
  //     path: ["players", 0, "player_name"],
  //   });
  // }

  const allNames = [
    ...data.players.map((p) => p.player_name.trim()),
    ...(hasSubName ? [data.substitute_name!.trim()] : []),
  ];
  const unique = new Set(allNames);
  if (unique.size !== allNames.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Each player In-game Name must be unique within the team",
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
  r1_room_pass: z.string().optional(),
  r2_room_id: z.string().optional(),
  r2_room_pass: z.string().optional(),
  r3_room_id: z.string().optional(),
  r3_room_pass: z.string().optional(),
  whatsapp_group_link: z.string().optional(),
  active_round: z.string().optional(),
  prize_1: z.string().optional(),
  prize_2: z.string().optional(),
  prize_3: z.string().optional(),
  prize_4: z.string().optional(),
});

export const adminLoginSchema = z.object({
  password: z.string().min(1, "Password required"),
});
