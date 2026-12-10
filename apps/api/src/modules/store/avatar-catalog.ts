/** Logical asset IDs never resolve request-controlled filesystem paths. */
const free = ["image1.png", "image2.png", "image3.png"];
const paid = [
  "Bee.png",
  "Cat.png",
  "Deer.png",
  "Eagle.png",
  "Hawk.png",
  "Horse.png",
  "Kurt.png",
  "Lion.png",
  "Robot.png",
  "Snow leopard.png",
  "Stork.png",
  "Turtle.png",
  "linooks.png",
];
export const avatarCatalog = [
  ...free.map((file, index) => ({ file, tier: "free", name: `Free owl ${index + 1}`, price: 0 })),
  ...paid.map((file) => ({ file, tier: "paid", name: file.replace(/\.png$/, ""), price: 40 })),
].map((asset) => ({
  ...asset,
  imageKey: `avatars/${asset.tier}/${asset.file}`,
  privateKey: `avatar-${asset.tier}-${asset.file.toLowerCase().replace(/ /g, "-")}`,
}));

export const avatarAsset = (logicalKey: string) =>
  avatarCatalog.find((asset) => asset.imageKey === logicalKey);
export const avatarLogicalKey = (privateKey: string) =>
  avatarCatalog.find((asset) => asset.privateKey === privateKey)?.imageKey ?? privateKey;
