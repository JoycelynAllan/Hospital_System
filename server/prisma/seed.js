import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/**
 * No demo doctors/patients. Optionally create one admin from server/.env:
 *   ADMIN_EMAIL=you@example.com
 *   ADMIN_PASSWORD=your-secure-password
 */
async function main() {
  const email = process.env.ADMIN_EMAIL;
  const plain = process.env.ADMIN_PASSWORD;

  if (!email || !plain) {
    console.log(
      "Seed skipped: set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env to create an admin user."
    );
    return;
  }

  const passwordHash = await bcrypt.hash(plain, 10);
  await prisma.user.upsert({
    where: { email },
    update: { passwordHash },
    create: {
      email,
      passwordHash,
      name: "Administrator",
      role: "ADMIN",
    },
  });
  console.log(`Admin user ready: ${email}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
