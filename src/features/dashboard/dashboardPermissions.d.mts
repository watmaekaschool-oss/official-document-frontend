export type DashboardTab = 'action' | 'inbox' | 'all' | 'acknowledged' | 'completed';
export function getDashboardTabs(role: string): DashboardTab[];
export function getActionLabel(role: string): string;
export function getAcknowledgedLabel(role: string): string;
