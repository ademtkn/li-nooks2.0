import assert from "node:assert/strict";
import { test } from "node:test";
import { GET } from "../app/media/avatar/route";
import { avatarAssets } from "./store-items";

test("the media route serves all sixteen original avatar files from the shared repo asset roots", async () => {
  for (const asset of avatarAssets) {
    const response = await GET(new Request(`http://localhost:8081${asset.previewUrl}`));
    assert.equal(response.status, 200, asset.imageKey);
    assert.equal(response.headers.get("Content-Type"), "image/png");
    const bytes = new Uint8Array(await response.arrayBuffer());
    assert.ok(bytes.length > 100, asset.imageKey);
    assert.deepEqual([...bytes.slice(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], asset.imageKey);
  }
});
test("avatar file lookup rejects path traversal and files outside the registry", async () => {
  for (const name of ["../image1.png", "missing.png", "Bee 2.png"]) {
    const response = await GET(
      new Request(`http://localhost/media/avatar?${new URLSearchParams({ set: "free", name })}`),
    );
    assert.equal(response.status, 404);
  }
});
