import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Incremental follow-up to 20260718_100300: that migration created
 * enum_achievements_template with ('classic', 'modern'). The AirBox Bootcamp
 * template ('airboxb') was added afterwards and is now the default, so the enum
 * needs that value and the column default needs to point at it.
 *
 * We recreate the enum (rename → create new → recast column → drop old) rather
 * than `ALTER TYPE ... ADD VALUE`, because a newly added enum value cannot be
 * used (e.g. as a column default) in the same transaction the migration runs in.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "achievements" ALTER COLUMN "template" DROP DEFAULT;
    ALTER TYPE "public"."enum_achievements_template" RENAME TO "enum_achievements_template_old";
    CREATE TYPE "public"."enum_achievements_template" AS ENUM('airboxb', 'classic', 'modern');
    ALTER TABLE "achievements"
      ALTER COLUMN "template" TYPE "public"."enum_achievements_template"
      USING "template"::text::"public"."enum_achievements_template";
    ALTER TABLE "achievements" ALTER COLUMN "template" SET DEFAULT 'airboxb';
    DROP TYPE "public"."enum_achievements_template_old";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "achievements" ALTER COLUMN "template" DROP DEFAULT;
    UPDATE "achievements" SET "template" = 'classic' WHERE "template" = 'airboxb';
    ALTER TYPE "public"."enum_achievements_template" RENAME TO "enum_achievements_template_old";
    CREATE TYPE "public"."enum_achievements_template" AS ENUM('classic', 'modern');
    ALTER TABLE "achievements"
      ALTER COLUMN "template" TYPE "public"."enum_achievements_template"
      USING "template"::text::"public"."enum_achievements_template";
    ALTER TABLE "achievements" ALTER COLUMN "template" SET DEFAULT 'classic';
    DROP TYPE "public"."enum_achievements_template_old";`)
}
