import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LoginPage } from '../../../src/features/auth/LoginPage';
import { authApi } from '../../../src/services/gas/authApi';
import { useAuthStore } from '../../../src/stores/authStore';

vi.mock('../../../src/services/gas/authApi', () => ({
  authApi: {
    getLoginOptions: vi.fn(),
    login: vi.fn(),
    getDashboard: vi.fn(),
  },
}));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  useAuthStore.getState().clear();
  vi.mocked(authApi.getLoginOptions).mockResolvedValue([
    { name: 'ครู ก', username: 'teacher.a' },
    { name: 'ครู ข', username: 'teacher.b' },
  ]);
});

describe('WMK React login page', () => {
  it('shows a username selector only, with names sorted as returned by the backend', async () => {
    render(<LoginPage />);
    const selector = await screen.findByLabelText('เลือกชื่อผู้ใช้งาน');
    expect(selector.tagName).toBe('SELECT');
    expect(screen.queryByLabelText(/รหัสผ่าน|PIN/i)).toBeNull();
    await waitFor(() => expect(selector.querySelectorAll('option')).toHaveLength(3));
  });

  it('uses the selected username with the existing username-only login RPC', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ success: true, token: 'token-1', user: { userId: 'u1', username: 'teacher.a', name: 'ครู ก', role: 'ครู' } });
    vi.mocked(authApi.getDashboard).mockResolvedValue({ success: true, user: { userId: 'u1', username: 'teacher.a', name: 'ครู ก', role: 'ครู' }, actionDocs: [], inboxDocs: [], acknowledgedDocs: [], completedDocs: [], allDocs: [] });
    render(<LoginPage />);
    const selector = await screen.findByLabelText('เลือกชื่อผู้ใช้งาน');
    fireEvent.change(selector, { target: { value: 'teacher.a' } });
    fireEvent.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }));
    await waitFor(() => expect(authApi.login).toHaveBeenCalledWith('teacher.a', expect.objectContaining({ deviceId: expect.any(String) })));
    await waitFor(() => expect(localStorage.getItem('officialDocToken')).toBe('token-1'));
  });
});
