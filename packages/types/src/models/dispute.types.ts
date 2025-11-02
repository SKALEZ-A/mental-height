export interface Dispute {
  id: string;
  bookingId: string;
  initiatorId: string;
  respondentId: string;
  type: DisputeType;
  reason: string;
  description: string;
  evidence: DisputeEvidence[];
  status: DisputeStatus;
  resolution?: DisputeResolution;
  assignedTo?: string;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
}

export enum DisputeType {
  SERVICE_NOT_PROVIDED = 'SERVICE_NOT_PROVIDED',
  POOR_QUALITY = 'POOR_QUALITY',
  PAYMENT_ISSUE = 'PAYMENT_ISSUE',
  CANCELLATION_DISPUTE = 'CANCELLATION_DISPUTE',
  REFUND_REQUEST = 'REFUND_REQUEST',
  OTHER = 'OTHER',
}

export enum DisputeStatus {
  OPEN = 'OPEN',
  UNDER_REVIEW = 'UNDER_REVIEW',
  AWAITING_RESPONSE = 'AWAITING_RESPONSE',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
  ESCALATED = 'ESCALATED',
}

export interface DisputeEvidence {
  id: string;
  type: EvidenceType;
  url: string;
  description?: string;
  uploadedBy: string;
  uploadedAt: Date;
}

export enum EvidenceType {
  IMAGE = 'IMAGE',
  DOCUMENT = 'DOCUMENT',
  VIDEO = 'VIDEO',
  SCREENSHOT = 'SCREENSHOT',
}

export interface DisputeResolution {
  decision: ResolutionDecision;
  explanation: string;
  refundAmount?: number;
  compensationAmount?: number;
  resolvedBy: string;
  resolvedAt: Date;
}

export enum ResolutionDecision {
  FAVOR_INITIATOR = 'FAVOR_INITIATOR',
  FAVOR_RESPONDENT = 'FAVOR_RESPONDENT',
  PARTIAL_REFUND = 'PARTIAL_REFUND',
  NO_ACTION = 'NO_ACTION',
}
