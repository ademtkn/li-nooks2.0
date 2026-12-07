import { z } from "zod";
import { Id, IsoDate } from "./common";
import { MessageSenderKind, NotificationType } from "./enums";

export const Message = z.object({
  id: Id,
  senderKind: MessageSenderKind,
  senderName: z.string(),
  subject: z.string().max(200),
  body: z.string().max(5000),
  sentAt: IsoDate,
  readAt: IsoDate.nullable(),
});
export type Message = z.infer<typeof Message>;

/** Alıcı hedefi: tek çocuk, seçili çocuklar, sınıf, öğretmenler, okul veya herkes. */
export const SendMessageRequest = z.object({
  recipient: z.object({
    kind: z.enum(["kid", "kids", "class", "teachers", "school", "all"]),
    ids: z.array(Id).max(500).optional(),
  }),
  subject: z.string().min(1).max(200),
  body: z.string().min(1).max(5000),
});
export type SendMessageRequest = z.infer<typeof SendMessageRequest>;

export const AppNotification = z.object({
  id: Id,
  type: NotificationType,
  title: z.string(),
  body: z.string(),
  payload: z.record(z.string(), z.unknown()).nullable(),
  readAt: IsoDate.nullable(),
  createdAt: IsoDate,
});
export type AppNotification = z.infer<typeof AppNotification>;
