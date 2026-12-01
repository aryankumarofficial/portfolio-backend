import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { admins } from "./db/schema";
import { hashPassword } from "./utils/hash";

const run = async () => {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;

  if (!email || !password) {
    const missing = ["ADMIN_EMAIL", "ADMIN_PASSWORD"].filter(
      (name) => !process.env[name],
    );
    console.error(`Missing required settings: ${missing.join(", ")}`);
    return 1;
  }

  const adminExists = await db.query.admins.findFirst({
    where: eq(admins.email, email),
  });

  if (adminExists) {
    console.log("Admin already exists.");
    return 0;
  }

  const passwordHash = await hashPassword(password);
  await db.insert(admins).values({ email, passwordHash });
  console.log("Admin created.");
  return 0;
};

const exitCode = await run().catch(() => {
  // Database errors can include query parameters.
  console.error("Admin seed failed. Check database connectivity and configuration.");
  return 1;
});

process.exit(exitCode);
