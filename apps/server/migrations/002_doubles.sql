CREATE TABLE doubles_rooms (
  code text PRIMARY KEY CHECK (code ~ '^[0-9]{6}$'),
  id uuid NOT NULL UNIQUE,
  rules text NOT NULL,
  revision integer NOT NULL DEFAULT 0,
  state jsonb NOT NULL,
  deadline timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE doubles_members (
  room_code text NOT NULL REFERENCES doubles_rooms(code) ON DELETE CASCADE,
  side integer NOT NULL CHECK (side IN (0,1)),
  profile_id uuid NOT NULL REFERENCES profiles(id),
  team jsonb NOT NULL,
  PRIMARY KEY(room_code,side),
  UNIQUE(room_code,profile_id)
);
CREATE TABLE doubles_choices (
  room_code text NOT NULL,
  side integer NOT NULL,
  turn integer NOT NULL,
  choice jsonb NOT NULL,
  PRIMARY KEY(room_code,side,turn),
  FOREIGN KEY(room_code,side) REFERENCES doubles_members(room_code,side) ON DELETE CASCADE
);
CREATE TABLE doubles_events (
  room_code text NOT NULL REFERENCES doubles_rooms(code) ON DELETE CASCADE,
  revision integer NOT NULL,
  snapshot jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(room_code,revision)
);
