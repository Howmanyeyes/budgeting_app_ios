import type { Attachment } from "@domain/index";

export interface AttachmentRepository {
  listByTransactionId(transactionId: string): Promise<Attachment[]>;
  save(attachment: Attachment): Promise<void>;
  delete(id: string): Promise<void>;
}

