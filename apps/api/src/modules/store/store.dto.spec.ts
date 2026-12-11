import { avatarAsset, avatarCatalog } from "./avatar-catalog";
import { StoreUpsertRequest } from "./store.dto";

describe("Store admin contract composition", () => {
  const input = {
    name: "Synthetic avatar",
    kind: "avatar",
    price: 0,
    status: "active",
    imageKey: "avatars/free/image1.png",
  };
  it("keeps exactly three free and thirteen paid original assets", () => {
    expect(avatarCatalog.filter((asset) => asset.tier === "free")).toHaveLength(3);
    expect(avatarCatalog.filter((asset) => asset.tier === "paid")).toHaveLength(13);
    expect(new Set(avatarCatalog.map((asset) => asset.privateKey)).size).toBe(16);
    expect(avatarAsset("avatars/paid/Snow leopard.png")?.privateKey).toBe(
      "avatar-paid-snow-leopard.png",
    );
    expect(avatarAsset("../../secrets.png")).toBeUndefined();
  });
  it("validates amounts, status and fields from the shared schemas", () => {
    expect(StoreUpsertRequest.parse(input)).toEqual(input);
    for (const changes of [
      { price: -1 },
      { price: 2_147_483_648 },
      { status: "published" },
      { name: " " },
      { owned: true },
      { imageKey: null },
    ]) {
      expect(StoreUpsertRequest.safeParse({ ...input, ...changes }).success).toBe(false);
    }
  });
});
