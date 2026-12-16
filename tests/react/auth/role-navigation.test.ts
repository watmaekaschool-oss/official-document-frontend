import { describe, expect, it } from 'vitest';
import { getDashboardTabs, getActionLabel, getAcknowledgedLabel } from '../../../src/features/dashboard/dashboardPermissions.mjs';

describe('existing WMK role navigation contract', () => {
  it('preserves the teacher navigation', () => {
    expect(getDashboardTabs('ครู')).toEqual(['inbox', 'all', 'acknowledged']);
    expect(getAcknowledgedLabel('ครู')).toBe('รับทราบแล้ว');
  });

  it('preserves the clerical workflow navigation', () => {
    expect(getDashboardTabs('ธุรการ')).toEqual(['action', 'inbox', 'all', 'acknowledged']);
    expect(getActionLabel('ธุรการ')).toBe('งานรอดำเนินการ');
  });

  it('preserves deputy director review navigation', () => {
    expect(getDashboardTabs('รองผู้อำนวยการ')).toEqual(['action', 'inbox', 'all', 'acknowledged']);
    expect(getActionLabel('รองผู้อำนวยการ')).toBe('รอพิจารณา');
  });

  it('preserves director decision navigation', () => {
    expect(getDashboardTabs('ผู้อำนวยการ')).toEqual(['action', 'inbox', 'all', 'acknowledged']);
    expect(getActionLabel('ผู้อำนวยการ')).toBe('รอสั่งการ');
  });

  it('preserves document maintenance admin restrictions', () => {
    expect(getDashboardTabs('ผู้ดูแลระบบสารบรรณ')).toEqual(['all', 'acknowledged']);
  });
});
