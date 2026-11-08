# Database Schema Reference & Entity Relationships

This document details the relational schema, entity relationships, and table structures across the 28 tables of the Skullbreaker PostgreSQL database.

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    organizations ||--o{ org_admin_roles : "assigns roles"
    organizations ||--o{ tournaments : "hosts"
    organizations ||--o{ org_policies : "defines"
    organizations ||--o{ org_wallets : "maintains"
    organizations ||--o{ org_audit_log : "records actions"
    organizations ||--o{ org_teams : "rosters"
    org_teams ||--o{ org_players : "contains"

    org_wallets ||--o{ org_credit_transactions : "logs transactions"

    tournaments ||--o{ tournament_teams : "registers"
    tournaments ||--o{ tournament_stages : "contains stages"
    tournaments ||--o{ tournament_matches : "schedules"
    tournaments ||--o{ pending_registrations : "buffers"
    tournaments ||--o{ banned_entities : "enforces bans"

    tournament_stages ||--o{ stage_groups : "partitions"
    stage_groups ||--o{ stage_group_teams : "allocates slots"
    tournament_teams ||--o{ stage_group_teams : "assigned to"
    tournament_teams ||--o{ tournament_players : "rosters"
    tournament_teams ||--o{ match_results : "scores"

    tournament_matches ||--o{ match_results : "yields"
    match_results ||--o{ match_player_results : "breaks down frags"

    tournament_stages ||--o{ qualification_snapshots : "freezes round state"
```

---

## 2. Table Inventory (28 Tables)

### Organizations & Tenancy Tier
1. **`organizations`**: Multi-tenant organizations (`id`, `name`, `slug`, `logo_url`, `theme_config`, `billing_cycle`, `commission_rate`, `created_at`).
2. **`org_admin_roles`**: Staff memberships and roles (`id`, `org_id`, `user_id`, `role`, `created_at`).
3. **`org_policies`**: Custom policies per organization (`id`, `org_id`, `type`, `title`, `content`).
4. **`org_wallets`**: Prepaid balance ledger for platform fees (`id`, `org_id`, `balance_credits`).
5. **`org_credit_transactions`**: Credit purchase & consumption transactions (`id`, `wallet_id`, `amount`, `type`).
6. **`org_audit_log`**: Administrative audit trail for tenant actions (`id`, `org_id`, `user_id`, `action`, `payload`).
7. **`org_teams`**: Long-term roster entities (`id`, `org_id`, `name`, `logo_url`).
8. **`org_players`**: Long-term player profiles (`id`, `team_id`, `name`, `ign`, `phone`).

### Tournament Management Tier
9. **`tournaments`**: Core tournament definitions (`id`, `org_id`, `title`, `slug`, `game`, `status`, `entry_fee`, `slots`, `auto_verify`, `cost_of_organising`).
10. **`tournament_teams`**: Registered teams in a tournament (`id`, `tournament_id`, `name`, `captain_name`, `captain_phone`, `captain_email`, `status`, `payment_id`, `has_free_slot`, `verified_by`).
11. **`tournament_players`**: Players rostered in a tournament team (`id`, `team_id`, `name`, `in_game_id`, `in_game_name`).
12. **`pending_registrations`**: Pre-payment registration queue buffer (`id`, `tournament_id`, `team_name`, `order_id`).
13. **`banned_entities`**: Disqualified or banned players and phone numbers (`id`, `tournament_id`, `identifier`, `reason`).

### Qualifier & Bracket Stages Tier
14. **`tournament_stages`**: Multi-stage brackets (`id`, `tournament_id`, `stage_number`, `name`, `format`, `status`).
15. **`stage_groups`**: Qualifier rooms/lobbies (`id`, `stage_id`, `group_number`, `room_id`, `room_password`, `status`).
16. **`stage_group_teams`**: Team assignments and standings (`id`, `group_id`, `team_id`, `slot_number`, `total_points`, `placement_points`, `kill_points`, `wwcd_count`).
17. **`qualification_snapshots`**: Frozen audit snapshots of standings (`id`, `stage_id`, `snapshot_data`, `created_at`).
18. **`tournament_templates`**: Reusable tournament configuration templates (`id`, `name`, `config`).

### Matches & Scoring Tier
19. **`tournament_matches`**: Individual lobby matches (`id`, `tournament_id`, `stage_id`, `group_id`, `match_number`, `map`, `status`).
20. **`match_results`**: Team match results (`id`, `match_id`, `team_id`, `placement`, `kills`, `pts`, `penalty_points`, `penalty_reason`).
21. **`match_player_results`**: Player kill breakdowns (`id`, `match_result_id`, `player_id`, `kills`).

### Platform Administration & System Tier
22. **`admin_roles`**: Global platform administrator permissions (`id`, `user_id`, `role`).
23. **`audit_logs`**: System-level administrative audit log (`id`, `user_id`, `action`, `details`).
24. **`prepaid_plans`**: Available prepaid credit packages (`id`, `name`, `credits`, `price_inr`).
25. **`sponsors`**: Tournament sponsor logos and metadata (`id`, `tournament_id`, `name`, `logo_url`).
26. **`content`**: Static site CMS and announcements (`id`, `slug`, `title`, `body`).
27. **`careers`**: Career postings (`id`, `title`, `department`, `location`).
28. **`contact_messages`**: Public contact form submissions (`id`, `name`, `email`, `message`).

---

## 3. Row Level Security (RLS) Coverage

All 28 tables have Row Level Security enabled in PostgreSQL:
- **Public Read Access**: Published tournaments, rules, sponsors, public team names, and match results.
- **Tenant-Guarded Access**: Organization management, billing wallets, policies, and participant contact details.
- **Captain Access**: Team check-in and private match room credentials.
- **Admin Access**: Superadmin and verified organization staff roles.

