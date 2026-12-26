CREATE TABLE profiles (
  id uuid PRIMARY KEY,
  name text NOT NULL UNIQUE,
  token_hash text NOT NULL UNIQUE,
  rating integer NOT NULL DEFAULT 1000,
  played integer NOT NULL DEFAULT 0 CHECK (played >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE online_rooms (
  code text PRIMARY KEY CHECK (code ~ '^[0-9]{6}$'),
  id uuid NOT NULL UNIQUE,
  revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
  rules text NOT NULL,
  catalog jsonb NOT NULL,
  state jsonb NOT NULL,
  deadline timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE room_members (
  room_code text NOT NULL REFERENCES online_rooms(code) ON DELETE CASCADE,
  side integer NOT NULL CHECK (side IN (0, 1)),
  profile_id uuid NOT NULL REFERENCES profiles(id),
  team jsonb NOT NULL,
  PRIMARY KEY (room_code, side),
  UNIQUE (room_code, profile_id)
);
CREATE TABLE room_choices (
  room_code text NOT NULL,
  side integer NOT NULL,
  turn integer NOT NULL CHECK (turn > 0),
  choice jsonb NOT NULL,
  PRIMARY KEY (room_code, side, turn),
  FOREIGN KEY (room_code, side) REFERENCES room_members(room_code, side) ON DELETE CASCADE
);
CREATE TABLE room_events (
  room_code text NOT NULL REFERENCES online_rooms(code) ON DELETE CASCADE,
  revision integer NOT NULL,
  snapshot jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (room_code, revision)
);
CREATE TABLE command_receipts (
  profile_id uuid NOT NULL REFERENCES profiles(id),
  command_id text NOT NULL,
  request_hash text NOT NULL,
  response jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, command_id)
);
CREATE TABLE match_results (
  battle_id uuid PRIMARY KEY REFERENCES online_rooms(id),
  winner integer NOT NULL CHECK (winner IN (-1, 0, 1)),
  replay jsonb NOT NULL,
  rated boolean NOT NULL,
  finished_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE rating_history (
  battle_id uuid NOT NULL REFERENCES match_results(battle_id),
  profile_id uuid NOT NULL REFERENCES profiles(id),
  before_rating integer NOT NULL,
  after_rating integer NOT NULL,
  PRIMARY KEY (battle_id, profile_id)
);
CREATE TABLE saved_teams (
  profile_id uuid NOT NULL REFERENCES profiles(id),
  id uuid NOT NULL,
  catalog jsonb NOT NULL,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, id)
);
CREATE TABLE tournaments (
  code text PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES profiles(id),
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE rate_windows (
  key text PRIMARY KEY,
  count integer NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE TABLE legacy_archive (
  source text NOT NULL,
  domain text NOT NULL,
  identity text NOT NULL,
  payload jsonb NOT NULL,
  sha256 text NOT NULL,
  imported_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (source, domain, identity)
);
CREATE INDEX rooms_deadline_idx ON online_rooms(deadline) WHERE deadline IS NOT NULL;
CREATE INDEX profiles_ranking_idx ON profiles(rating DESC, name) WHERE played > 0;
CREATE INDEX receipts_created_idx ON command_receipts(created_at);
CREATE INDEX rate_expiry_idx ON rate_windows(expires_at);
