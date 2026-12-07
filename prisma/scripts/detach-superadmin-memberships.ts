import { PrismaClient } from "@prisma/client";
import { parseServerEnv, resolveDirectDatabaseUrl } from "../../src/lib/env";
import { detachSuperAdminMemberships } from "../../src/modules/tenants/detach-superadmin-memberships";

async function main() {
  const env = parseServerEnv(process.env);
  const datasourceUrl = resolveDirectDatabaseUrl(env);
  const prisma = new PrismaClient({
    ...(datasourceUrl ? { datasourceUrl } : {}),
  });

  try {
    const result = await detachSuperAdminMemberships(prisma);
    console.log("[detach-superadmin-memberships]", JSON.stringify(result, null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("[detach-superadmin-memberships] Falha:", error);
  process.exitCode = 1;
});
