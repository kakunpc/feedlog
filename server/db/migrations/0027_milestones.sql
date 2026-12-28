CREATE TABLE milestone (
  id uuid PRIMARY KEY,
  org_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  name varchar(80) NOT NULL,
  color varchar(7) NOT NULL CHECK (color ~ '^#[0-9A-Fa-f]{6}$')
);
--> statement-breakpoint
CREATE UNIQUE INDEX milestone_org_name ON milestone (org_id, name);
--> statement-breakpoint
CREATE TABLE post_milestone (
  post_id uuid NOT NULL REFERENCES post(id) ON DELETE CASCADE,
  milestone_id uuid NOT NULL REFERENCES milestone(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, milestone_id)
);
--> statement-breakpoint
CREATE INDEX post_milestone_lookup ON post_milestone (milestone_id, post_id);
