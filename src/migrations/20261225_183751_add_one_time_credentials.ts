import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_one_time_credentials_template" AS ENUM('airboxb', 'classic', 'ecocrafting', 'modern', 'volunteer');
  CREATE TYPE "public"."enum_one_time_credentials_achievement_type" AS ENUM('Badge', 'Certificate', 'Diploma', 'Course', 'Workshop');
  CREATE TABLE "one_time_credentials" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"recipient_name" varchar NOT NULL,
  	"recipient_email" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"description" varchar NOT NULL,
  	"criteria_narrative" varchar NOT NULL,
  	"template" "enum_one_time_credentials_template" DEFAULT 'volunteer' NOT NULL,
  	"achievement_type" "enum_one_time_credentials_achievement_type" DEFAULT 'Certificate' NOT NULL,
  	"issuer_id" integer NOT NULL,
  	"expiration_date" timestamp(3) with time zone,
  	"image_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "credentials" ALTER COLUMN "achievement_id" DROP NOT NULL;
  ALTER TABLE "credentials" ADD COLUMN "one_time_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "one_time_credentials_id" integer;
  ALTER TABLE "one_time_credentials" ADD CONSTRAINT "one_time_credentials_issuer_id_profiles_id_fk" FOREIGN KEY ("issuer_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "one_time_credentials" ADD CONSTRAINT "one_time_credentials_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "one_time_credentials_issuer_idx" ON "one_time_credentials" USING btree ("issuer_id");
  CREATE INDEX "one_time_credentials_image_idx" ON "one_time_credentials" USING btree ("image_id");
  CREATE INDEX "one_time_credentials_updated_at_idx" ON "one_time_credentials" USING btree ("updated_at");
  CREATE INDEX "one_time_credentials_created_at_idx" ON "one_time_credentials" USING btree ("created_at");
  ALTER TABLE "credentials" ADD CONSTRAINT "credentials_one_time_id_one_time_credentials_id_fk" FOREIGN KEY ("one_time_id") REFERENCES "public"."one_time_credentials"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_one_time_credentials_fk" FOREIGN KEY ("one_time_credentials_id") REFERENCES "public"."one_time_credentials"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "credentials_one_time_idx" ON "credentials" USING btree ("one_time_id");
  CREATE INDEX "payload_locked_documents_rels_one_time_credentials_id_idx" ON "payload_locked_documents_rels" USING btree ("one_time_credentials_id");`)

  // Every volunteering credential issued so far becomes its own entry. The text
  // comes from the signed document, which is left as it is, so the public link,
  // ID and signature do not change.
  await db.execute(sql`
  DO $$
  DECLARE
    c record;
    entry_id integer;
  BEGIN
    FOR c IN
      SELECT cr.id, cr.name, cr.issuer_id, cr.expiration_date, cr.issuance_date,
             r.name AS recipient_name, r.email AS recipient_email,
             a.name AS a_name, a.description, a.criteria_narrative, a.achievement_type, a.image_id,
             cr.verifiable_credential #> '{credentialSubject,achievement}' AS signed
      FROM credentials cr
      JOIN achievements a ON a.id = cr.achievement_id
      JOIN profiles r ON r.id = cr.recipient_id
      WHERE a.template = 'volunteer'
      ORDER BY cr.id
    LOOP
      INSERT INTO one_time_credentials
        (recipient_name, recipient_email, name, description, criteria_narrative, template,
         achievement_type, issuer_id, expiration_date, image_id, created_at)
      VALUES
        (c.recipient_name, c.recipient_email,
         COALESCE(c.signed ->> 'name', c.a_name),
         COALESCE(c.signed ->> 'description', c.description),
         COALESCE(c.signed #>> '{criteria,narrative}', c.criteria_narrative),
         'volunteer', c.achievement_type::text::enum_one_time_credentials_achievement_type,
         c.issuer_id, c.expiration_date, c.image_id, c.issuance_date)
      RETURNING id INTO entry_id;
      UPDATE credentials SET one_time_id = entry_id, achievement_id = NULL WHERE id = c.id;
    END LOOP;
  END $$;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // One-time credentials have no achievement to go back to.
  const { rows } = await db.execute(sql`SELECT 1 FROM "credentials" WHERE "achievement_id" IS NULL LIMIT 1`)
  if (rows.length > 0) {
    throw new Error('One-time credentials exist: give them an achievement before migrating down.')
  }
  await db.execute(sql`
   ALTER TABLE "one_time_credentials" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "one_time_credentials" CASCADE;
  ALTER TABLE "credentials" DROP CONSTRAINT IF EXISTS "credentials_one_time_id_one_time_credentials_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_one_time_credentials_fk";
  
  DROP INDEX "credentials_one_time_idx";
  DROP INDEX "payload_locked_documents_rels_one_time_credentials_id_idx";
  ALTER TABLE "credentials" ALTER COLUMN "achievement_id" SET NOT NULL;
  ALTER TABLE "credentials" DROP COLUMN "one_time_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "one_time_credentials_id";
  DROP TYPE "public"."enum_one_time_credentials_template";
  DROP TYPE "public"."enum_one_time_credentials_achievement_type";`)
}
