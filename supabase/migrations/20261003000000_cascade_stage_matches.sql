-- Migration to add ON DELETE CASCADE on foreign keys pointing to tournament_stages and stage_groups from tournament_matches

-- 1. tournament_matches.stage_id -> tournament_stages(id)
ALTER TABLE public.tournament_matches
  DROP CONSTRAINT IF EXISTS tournament_matches_stage_id_fkey,
  ADD CONSTRAINT tournament_matches_stage_id_fkey
    FOREIGN KEY (stage_id)
    REFERENCES public.tournament_stages(id)
    ON DELETE CASCADE;

-- 2. tournament_matches.stage_group_id -> stage_groups(id)
ALTER TABLE public.tournament_matches
  DROP CONSTRAINT IF EXISTS tournament_matches_stage_group_id_fkey,
  ADD CONSTRAINT tournament_matches_stage_group_id_fkey
    FOREIGN KEY (stage_group_id)
    REFERENCES public.stage_groups(id)
    ON DELETE CASCADE;
