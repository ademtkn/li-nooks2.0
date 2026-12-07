import type { ComponentPropsWithoutRef, ElementType } from "react";
import { type MascotPose, mascotPath, mascotSize } from "../mascot";

type OwnProps<C extends ElementType> = {
  pose?: MascotPose;
  /** Dekoratif kullanımda boş bırakın; ekran okuyucu görseli atlar. */
  alt?: string;
  /** Piksel genişliği; yükseklik görselin oranından hesaplanır. */
  width?: number;
  /** Görseller başka bir kökten sunuluyorsa (ör. admin) tam adres öneki. */
  baseUrl?: string;
  /** `next/image` gibi bir görsel bileşeni. */
  as?: C;
};

export type MascotProps<C extends ElementType = "img"> = OwnProps<C> &
  Omit<ComponentPropsWithoutRef<C>, keyof OwnProps<C> | "src" | "height">;

export function Mascot<C extends ElementType = "img">({
  pose = "wave",
  alt = "",
  width,
  baseUrl = "",
  as,
  ...rest
}: MascotProps<C>) {
  const Image: ElementType = as ?? "img";
  const source = mascotSize(pose);
  const renderWidth = width ?? source.width;
  const renderHeight = Math.round((renderWidth * source.height) / source.width);
  return (
    <Image
      src={`${baseUrl}${mascotPath(pose)}`}
      alt={alt}
      width={renderWidth}
      height={renderHeight}
      {...rest}
    />
  );
}
