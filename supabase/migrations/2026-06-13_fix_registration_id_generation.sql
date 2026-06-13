-- Migration: Redefine generate_registration_id to fill gaps by reusing the smallest unused slot ID
CREATE OR REPLACE FUNCTION generate_registration_id()
RETURNS TEXT AS $$
DECLARE
  next_num INTEGER := 1;
  found_id TEXT;
BEGIN
  LOOP
    found_id := 'CTX-BGMI-' || LPAD(next_num::TEXT, 3, '0');
    IF NOT EXISTS (SELECT 1 FROM teams WHERE registration_id = found_id) THEN
      RETURN found_id;
    END IF;
    next_num := next_num + 1;
  END LOOP;
END;
$$ LANGUAGE plpgsql;
