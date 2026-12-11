import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "profiles_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  ALTER TABLE "profiles" DROP CONSTRAINT "profiles_user_id_users_id_fk";
  
  DROP INDEX "profiles_user_idx";
  ALTER TABLE "users" ADD COLUMN "authentik_sub" varchar;
  ALTER TABLE "profiles_rels" ADD CONSTRAINT "profiles_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "profiles_rels" ADD CONSTRAINT "profiles_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "profiles_rels_order_idx" ON "profiles_rels" USING btree ("order");
  CREATE INDEX "profiles_rels_parent_idx" ON "profiles_rels" USING btree ("parent_id");
  CREATE INDEX "profiles_rels_path_idx" ON "profiles_rels" USING btree ("path");
  CREATE INDEX "profiles_rels_users_id_idx" ON "profiles_rels" USING btree ("users_id");
  CREATE UNIQUE INDEX "users_authentik_sub_idx" ON "users" USING btree ("authentik_sub");
  -- Profile.user became hasMany: keep every existing profile ↔ account link.
  INSERT INTO "profiles_rels" ("order", "parent_id", "path", "users_id")
    SELECT 1, "id", 'user', "user_id" FROM "profiles" WHERE "user_id" IS NOT NULL;
  ALTER TABLE "profiles" DROP COLUMN "user_id";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Back to a single account per profile: keep the first linked account.
  await db.execute(sql`
   ALTER TABLE "profiles" ADD COLUMN "user_id" integer;
  UPDATE "profiles" SET "user_id" = r."users_id"
    FROM (
      SELECT DISTINCT ON ("parent_id") "parent_id", "users_id"
      FROM "profiles_rels"
      WHERE "path" = 'user' AND "users_id" IS NOT NULL
      ORDER BY "parent_id", "order", "id"
    ) AS r
    WHERE r."parent_id" = "profiles"."id";
  ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "profiles_user_idx" ON "profiles" USING btree ("user_id");
  ALTER TABLE "profiles_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "profiles_rels" CASCADE;
  DROP INDEX "users_authentik_sub_idx";
  ALTER TABLE "users" DROP COLUMN "authentik_sub";`)
}
