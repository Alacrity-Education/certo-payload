import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_achievements_template" ADD VALUE 'ecocrafting' BEFORE 'modern';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "achievements" ALTER COLUMN "template" SET DATA TYPE text;
  ALTER TABLE "achievements" ALTER COLUMN "template" SET DEFAULT 'airboxb'::text;
  DROP TYPE "public"."enum_achievements_template";
  CREATE TYPE "public"."enum_achievements_template" AS ENUM('airboxb', 'classic', 'modern');
  ALTER TABLE "achievements" ALTER COLUMN "template" SET DEFAULT 'airboxb'::"public"."enum_achievements_template";
  ALTER TABLE "achievements" ALTER COLUMN "template" SET DATA TYPE "public"."enum_achievements_template" USING "template"::"public"."enum_achievements_template";`)
}
