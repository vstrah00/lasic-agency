import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "properties" ADD COLUMN "exact_location" boolean DEFAULT true;
  ALTER TABLE "_properties_v" ADD COLUMN "version_exact_location" boolean DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "properties" DROP COLUMN "exact_location";
  ALTER TABLE "_properties_v" DROP COLUMN "version_exact_location";`)
}
