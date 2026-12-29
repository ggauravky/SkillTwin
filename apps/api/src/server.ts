import { app } from "./app.js";
import { config } from "./config.js";
import { dbService } from "./modules/database/database.service.js";
import { cacheService } from "./modules/cache/redis-cache.service.js";

async function bootstrap() {
  // Warm up MongoDB and Redis before accepting HTTP traffic so the first request
  // never hits an uninitialized in-memory collection or cold cache.
  await Promise.all([dbService.initialize(), cacheService.initialize()]);

  app.listen(config.API_PORT, () => {
    console.log(
      `SkillTwin API listening on http://localhost:${config.API_PORT} (cache: ${cacheService.getMode()})`
    );
  });
}

bootstrap().catch((err) => {
  console.error("Failed to start SkillTwin API server:", err);
  process.exit(1);
});
