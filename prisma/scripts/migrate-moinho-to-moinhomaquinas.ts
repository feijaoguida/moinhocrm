import { PrismaClient } from "@prisma/client";
import { parseServerEnv, resolveDirectDatabaseUrl } from "../../src/lib/env";
import { migrateMoinhoTenantSlug } from "../../src/modules/tenants/migrate-moinho-slug";

async function main() {
  const env = parseServerEnv(process.env);
  const datasourceUrl = resolveDirectDatabaseUrl(env);
  const prisma = new PrismaClient({
    ...(datasourceUrl ? { datasourceUrl } : {}),
  });

  try {
    const result = await migrateMoinhoTenantSlug(prisma, env);
    console.log("[migrate-moinho-to-moinhomaquinas]", JSON.stringify(result, null, 2));

    if (result.status === "conflict") {
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("[migrate-moinho-to-moinhomaquinas] Falha:", error);
  process.exitCode = 1;
});

