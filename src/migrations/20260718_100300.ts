import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_achievements_template" AS ENUM('classic', 'modern');
  ALTER TABLE "achievements" ADD COLUMN IF NOT EXISTS "template" "enum_achievements_template" DEFAULT 'classic';

  ALTER TABLE "achievements" DROP CONSTRAINT IF EXISTS "achievements_print_template_bg_image_id_media_id_fk";
  ALTER TABLE "achievements" DROP CONSTRAINT IF EXISTS "achievements_print_template_screen_bg_image_id_media_id_fk";
  DROP INDEX IF EXISTS "achievements_print_template_print_template_bg_image_idx";
  DROP INDEX IF EXISTS "achievements_print_template_print_template_screen_bg_ima_idx";
  ALTER TABLE "achievements" DROP COLUMN IF EXISTS "print_template_bg_image_id";
  ALTER TABLE "achievements" DROP COLUMN IF EXISTS "print_template_bg_color";
  ALTER TABLE "achievements" DROP COLUMN IF EXISTS "print_template_accent_color";
  ALTER TABLE "achievements" DROP COLUMN IF EXISTS "print_template_font";
  ALTER TABLE "achievements" DROP COLUMN IF EXISTS "print_template_border_style";
  ALTER TABLE "achievements" DROP COLUMN IF EXISTS "print_template_bg_opacity";
  ALTER TABLE "achievements" DROP COLUMN IF EXISTS "print_template_show_qr";
  ALTER TABLE "achievements" DROP COLUMN IF EXISTS "print_template_screen_bg_image_id";
  ALTER TABLE "achievements" DROP COLUMN IF EXISTS "print_template_screen_bg_opacity";
  DROP TYPE IF EXISTS "public"."enum_achievements_print_template_font";
  DROP TYPE IF EXISTS "public"."enum_achievements_print_template_border_style";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_achievements_print_template_font" AS ENUM('Georgia, serif', '''Palatino Linotype'', Palatino, serif', 'Garamond, serif', '''Times New Roman'', Times, serif', 'Arial, Helvetica, sans-serif', '''Helvetica Neue'', Helvetica, Arial, sans-serif');
  CREATE TYPE "public"."enum_achievements_print_template_border_style" AS ENUM('solid', 'double', 'dashed', 'none');
  ALTER TABLE "achievements" ADD COLUMN "print_template_bg_image_id" integer;
  ALTER TABLE "achievements" ADD COLUMN "print_template_bg_color" varchar DEFAULT '#ffffff';
  ALTER TABLE "achievements" ADD COLUMN "print_template_accent_color" varchar DEFAULT '#6550a3';
  ALTER TABLE "achievements" ADD COLUMN "print_template_font" "enum_achievements_print_template_font" DEFAULT 'Georgia, serif';
  ALTER TABLE "achievements" ADD COLUMN "print_template_border_style" "enum_achievements_print_template_border_style" DEFAULT 'solid';
  ALTER TABLE "achievements" ADD COLUMN "print_template_bg_opacity" numeric DEFAULT 100;
  ALTER TABLE "achievements" ADD COLUMN "print_template_show_qr" boolean DEFAULT true;
  ALTER TABLE "achievements" ADD COLUMN "print_template_screen_bg_image_id" integer;
  ALTER TABLE "achievements" ADD COLUMN "print_template_screen_bg_opacity" numeric DEFAULT 20;
  ALTER TABLE "achievements" ADD CONSTRAINT "achievements_print_template_bg_image_id_media_id_fk" FOREIGN KEY ("print_template_bg_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "achievements" ADD CONSTRAINT "achievements_print_template_screen_bg_image_id_media_id_fk" FOREIGN KEY ("print_template_screen_bg_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "achievements_print_template_print_template_bg_image_idx" ON "achievements" USING btree ("print_template_bg_image_id");
  CREATE INDEX "achievements_print_template_print_template_screen_bg_ima_idx" ON "achievements" USING btree ("print_template_screen_bg_image_id");
  ALTER TABLE "achievements" DROP COLUMN IF EXISTS "template";
  DROP TYPE IF EXISTS "public"."enum_achievements_template";`)
}
