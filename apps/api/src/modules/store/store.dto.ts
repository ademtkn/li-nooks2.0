import { ActiveStatus, BookUpsertRequest, StoreItem } from "@linooks/contracts";

// Temporary named admin envelope, entirely composed from shared field schemas.
// Lead can promote this exact shape into contracts without changing the wire format.
export const StoreUpsertRequest = StoreItem.pick({ name: true, kind: true, price: true })
  .extend({
    name: StoreItem.shape.name.trim().min(1).max(120),
    price: StoreItem.shape.price.max(2_147_483_647),
    status: ActiveStatus,
    imageKey: BookUpsertRequest.shape.coverAssetKey.unwrap().min(1).max(200),
  })
  .strict();
export type StoreUpsertRequest = ReturnType<typeof StoreUpsertRequest.parse>;
export const AdminStoreItem = StoreUpsertRequest.pick({ status: true, imageKey: true }).extend({
  item: StoreItem,
});
