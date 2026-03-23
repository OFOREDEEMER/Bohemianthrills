import { loadEnvConfig } from "@next/env";
import { seedMonetization } from "../src/lib/db/seed-monetization";

const projectDir = process.cwd();
loadEnvConfig(projectDir);

seedMonetization()
  .then(() => {
    console.log("Monetization seed complete.");
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
