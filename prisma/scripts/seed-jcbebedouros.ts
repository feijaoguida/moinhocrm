import { PrismaClient } from "@prisma/client";
import { parseServerEnv, resolveDirectDatabaseUrl } from "../../src/lib/env";
import { seedJcBebedouros } from "../seeds/jcbebedouros";

const seedEnv = parseServerEnv(process.env);
const datasourceUrl = resolveDirectDatabaseUrl(seedEnv);

const prisma = new PrismaClient({
  ...(datasourceUrl ? { datasourceUrl } : {}),
});

seedJcBebedouros(prisma)
  .catch((error) => {
    console.error("Erro ao executar seed JC Bebedouros:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
