import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "credentials" ADD COLUMN "issued_by_id" integer;
  ALTER TABLE "credentials" ADD CONSTRAINT "credentials_issued_by_id_users_id_fk" FOREIGN KEY ("issued_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "credentials_issued_by_idx" ON "credentials" USING btree ("issued_by_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "credentials" DROP CONSTRAINT "credentials_issued_by_id_users_id_fk";
  
  DROP INDEX "credentials_issued_by_idx";
  ALTER TABLE "credentials" DROP COLUMN "issued_by_id";`)
}
