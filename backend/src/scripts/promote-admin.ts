/**
 * Torna uma conta existente administradora.
 * Uso (na pasta backend, com DATABASE_URL no .env):
 *   npm run admin:promote -- voce@exemplo.com
 * A conta precisa ter sido criada antes pelo site (tela "Criar conta").
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Informe o e-mail: npm run admin:promote -- voce@exemplo.com");
  process.exit(1);
}

const prisma = new PrismaClient();

try {
  const user = await prisma.user.update({ where: { email }, data: { role: "ADMIN" }, select: { name: true, email: true } });
  console.log(`✔ ${user.name} <${user.email}> agora é ADMIN. Saia e entre de novo no site para acessar /admin.`);
} catch {
  console.error(`Nenhuma conta encontrada com o e-mail ${email}. Crie a conta no site primeiro.`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
