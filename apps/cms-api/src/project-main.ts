import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { createApplication } from "./app.js";
import { readConfig } from "./config.js";
import { connectDatabase } from "./database/connection.js";
import type { ContentDefinition } from "./content/model.js";

/** Operator-selected, built, trusted code module; never an HTTP or CMS upload input. */
async function main() {
  if (!process.env.CMS_CONTENT_MODULE)
    throw new Error("CMS_CONTENT_MODULE required");
  const project = (await import(
    pathToFileURL(resolve(process.env.CMS_CONTENT_MODULE)).href
  )) as { contentDefinitions: ContentDefinition[] };
  if (
    !Array.isArray(project.contentDefinitions) ||
    !project.contentDefinitions.length ||
    project.contentDefinitions.some(
      (d) => typeof d.validate !== "function" || typeof d.typeKey !== "string",
    )
  )
    throw new Error("Invalid content module");
  const config = readConfig();
  const connection = connectDatabase(config.DATABASE_URL);
  let system: Awaited<ReturnType<typeof createApplication>> | undefined;
  let closing = false;
  async function close() {
    if (closing) return;
    closing = true;
    try {
      await system?.app.close();
    } finally {
      await connection.close();
    }
  }
  try {
    system = await createApplication(
      config,
      connection.db,
      project.contentDefinitions,
    );
    await system.app.listen(config.PORT, config.HOST);
    process.once("SIGINT", () => {
      void close();
    });
    process.once("SIGTERM", () => {
      void close();
    });
    console.info(`Project CMS listening on port ${config.PORT}`);
  } catch (error) {
    await close();
    throw error;
  }
}
main().catch(() => {
  console.error(
    "Project CMS startup failed. Check local module, database and configuration.",
  );
  process.exitCode = 1;
});
