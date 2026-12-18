import type { Prisma, PrismaClient } from "@prisma/client";
import { translate } from "@/lib/i18n";

type Db = PrismaClient | Prisma.TransactionClient;

export type NotificationKind =
  | "application_received"
  | "application_approved"
  | "application_rejected"
  | "application_closed"
  | "rank_up"
  | "points_queued";

/**
 * Stores the translation key and its values, so each person reads it in their own language.
 * An English copy is kept in title/message for anything that reads the table directly.
 */
export async function notify(
  db: Db,
  userIds: string | string[],
  kind: NotificationKind,
  vars: Record<string, string | number> = {},
  link?: string,
) {
  const ids = [...new Set(Array.isArray(userIds) ? userIds : [userIds])];
  if (!ids.length) return;
  const type = kind === "application_approved" || kind === "rank_up" ? "SUCCESS" : kind === "points_queued" ? "WARNING" : "INFO";
  await db.notification.createMany({
    data: ids.map((userId) => ({
      userId,
      kind,
      vars,
      type,
      link,
      title: translate("en", `notif.${kind}.title`, vars),
      message: translate("en", `notif.${kind}.body`, vars),
    })),
  });
}
