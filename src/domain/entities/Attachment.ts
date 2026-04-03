export interface Attachment {
  id: string;
  transactionId: string;
  kind: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  blobRef: string;
  createdAt: string;
}

