ALTER TABLE online_rooms ADD COLUMN tournament_code text REFERENCES tournaments(code);
ALTER TABLE online_rooms ADD COLUMN tournament_match integer;
CREATE UNIQUE INDEX tournament_room_match_idx ON online_rooms(tournament_code,tournament_match)
  WHERE tournament_code IS NOT NULL;
