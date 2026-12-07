import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../database/database.service";
import { auditLogs } from "../../database/schema";

export interface AuditEvent {
  actorId?: string;
  action: string;
  entity: string;
  entityId?: string;
  ip?: string;
}

/** Authentication events deliberately never contain credentials or token snapshots. */
@Injectable()
export class AuditService {
  constructor(private readonly database: DatabaseService) {}

  async record(
    event: AuditEvent,
    executor: Pick<DatabaseService["db"], "insert"> = this.database.db,
  ): Promise<void> {
    await executor.insert(auditLogs).values(event);
  }
}
