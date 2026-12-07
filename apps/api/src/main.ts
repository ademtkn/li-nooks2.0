import { ConfigService } from "@nestjs/config";
import { createApplication } from "./application";

async function bootstrap(): Promise<void> {
  const app = await createApplication();
  await app.listen(app.get(ConfigService).getOrThrow<number>("PORT"), "0.0.0.0");
}

void bootstrap().catch(() => {
  process.stderr.write("API startup failed; check environment and local services.\n");
  process.exit(1);
});
