import type { AttachmentRepository } from "@app/ports";
import type { Attachment } from "@domain/index";
import { BudgetingAppDatabase } from "./BudgetingAppDatabase";

export class DexieAttachmentRepository implements AttachmentRepository {
  constructor(private readonly db: BudgetingAppDatabase) {}

  async listByTransactionId(transactionId: string): Promise<Attachment[]> {
    return this.db.attachments.where("transactionId").equals(transactionId).toArray();
  }

  async save(attachment: Attachment): Promise<void> {
    await this.db.attachments.put(attachment);
  }

  async delete(id: string): Promise<void> {
    await this.db.attachments.delete(id);
  }
}

