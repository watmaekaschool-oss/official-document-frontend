import { afterEach, describe, expect, it, vi } from 'vitest';

const { callRpcMock } = vi.hoisted(() => ({ callRpcMock: vi.fn() }));
vi.mock('../../../src/services/gas/rpcApi', () => ({ callRpc: callRpcMock }));

import { authApi } from '../../../src/services/gas/authApi';

afterEach(() => callRpcMock.mockReset());

describe('GAS request deduplication', () => {
  it('shares an in-flight dashboard RPC for the same session token', async () => {
    let resolveRequest: ((value: unknown) => void) | undefined;
    callRpcMock.mockReturnValue(new Promise((resolve) => { resolveRequest = resolve; }));
    const first = authApi.getDashboard('session-a');
    const second = authApi.getDashboard('session-a');
    expect(first).toBe(second);
    expect(callRpcMock).toHaveBeenCalledTimes(1);
    resolveRequest?.({ success: true });
    await first;
    const next = authApi.getDashboard('session-a');
    expect(next).not.toBe(first);
  });

  it('does not share dashboard requests across different session tokens', () => {
    callRpcMock.mockImplementation(() => new Promise(() => undefined));
    const first = authApi.getDashboard('session-a');
    const second = authApi.getDashboard('session-b');
    expect(first).not.toBe(second);
    expect(callRpcMock).toHaveBeenCalledTimes(2);
  });

  it('shares the login directory request during React StrictMode effect replay', () => {
    callRpcMock.mockImplementation(() => new Promise(() => undefined));
    const first = authApi.getLoginOptions();
    const second = authApi.getLoginOptions();
    expect(first).toBe(second);
    expect(callRpcMock).toHaveBeenCalledTimes(1);
  });
});
