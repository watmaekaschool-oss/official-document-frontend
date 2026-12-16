
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { LoginPage } from '../../../src/features/auth/LoginPage';
import { authApi } from '../../../src/services/gas/authApi';
import { useAuthStore } from '../../../src/stores/authStore';

vi.mock('../../../src/services/gas/authApi', () => ({
  authApi: {
    getLoginOptions: vi.fn(),
    login: vi.fn(),
    getDashboard: vi.fn(),
    logout: vi.fn(),
  },
}));

let queryClient: QueryClient;

beforeEach(() => {
  vi.resetAllMocks();

  localStorage.clear();
  sessionStorage.clear();
  useAuthStore.getState().clear();

  queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity,
      },
      mutations: {
        retry: false,
      },
    },
  });

  vi.mocked(authApi.getLoginOptions).mockResolvedValue([
    { name: 'ครู ก', username: 'teacher.a' },
    { name: 'ครู ข', username: 'teacher.b' },
  ]);
});

afterEach(() => {
  cleanup();
  queryClient.clear();
});

function renderLogin() {
  return render(
    <QueryClientProvider client={queryClient}>
      <LoginPage />
    </QueryClientProvider>
  );
}

describe('WMK React login page', () => {
  it('shows a username selector only, with names sorted as returned by the backend', async () => {
    renderLogin();

    const selector = await screen.findByLabelText(
      'เลือกชื่อผู้ใช้งาน'
    ) as HTMLSelectElement;

    expect(selector.tagName).toBe('SELECT');

    expect(
      screen.queryByLabelText(/รหัสผ่าน|PIN/i)
    ).toBeNull();

    await waitFor(() => {
      expect(selector.options).toHaveLength(3);
      expect(selector.disabled).toBe(false);
    });

    expect(
      Array.from(selector.options).map(option => option.value)
    ).toEqual(['', 'teacher.a', 'teacher.b']);
  });

  it('uses the selected username with the existing username-only login RPC', async () => {
    const user = {
      userId: 'u1',
      username: 'teacher.a',
      name: 'ครู ก',
      role: 'ครู',
    };

    vi.mocked(authApi.login).mockResolvedValue({
      success: true,
      token: 'token-1',
      user,
    });

    vi.mocked(authApi.getDashboard).mockResolvedValue({
      success: true,
      user,
      actionDocs: [],
      inboxDocs: [],
      acknowledgedDocs: [],
      completedDocs: [],
      allDocs: [],
    });

    renderLogin();

    const selector = await screen.findByLabelText(
      'เลือกชื่อผู้ใช้งาน'
    ) as HTMLSelectElement;

    await waitFor(() => {
      expect(selector.options).toHaveLength(3);
      expect(selector.disabled).toBe(false);
    });

    fireEvent.change(selector, {
      target: { value: 'teacher.a' },
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'เข้าสู่ระบบ',
      })
    );

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith(
        'teacher.a',
        expect.objectContaining({
          deviceId: expect.any(String),
        })
      );

      expect(localStorage.getItem('officialDocToken'))
        .toBe('token-1');

      expect(useAuthStore.getState().status)
        .toBe('authenticated');
    });

    expect(
      queryClient.getQueryData(['dashboard', 'token-1'])
    ).toBeDefined();
  });
});
