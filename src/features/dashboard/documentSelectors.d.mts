export type AcknowledgementFilter = 'all' | 'unread' | 'read' | 'incomplete' | 'complete';
export interface DashboardDocumentBuckets<TDocument> {
  actionDocs?: TDocument[];
  inboxDocs?: TDocument[];
  allDocs?: TDocument[];
  acknowledgedDocs?: TDocument[];
  completedDocs?: TDocument[];
}
export interface DashboardDocumentSelection<TDocument = Record<string, unknown>> {
  items: TDocument[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
export function selectDashboardDocuments<TDocument = Record<string, unknown>>(options?: {
  dashboard?: DashboardDocumentBuckets<TDocument> | null;
  tab?: 'action' | 'inbox' | 'all' | 'acknowledged' | 'completed';
  userId?: string;
  query?: string;
  acknowledgementFilter?: AcknowledgementFilter;
  page?: number;
  pageSize?: number;
}): DashboardDocumentSelection<TDocument>;
