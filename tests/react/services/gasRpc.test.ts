import { afterEach, describe, expect, it, vi } from 'vitest';
import { gasCall, GasRpcError } from '../../../src/services/gas/gasRpc';

afterEach(() => {
  vi.restoreAllMocks();
  delete window.google;
});

describe('google.script.run adapter', () => {
  it('rejects clearly when the page is not hosted by Apps Script', async () => {
    await expect(gasCall('getWmkLoginOptions')).rejects.toMatchObject({
      name: 'GasRpcError',
      functionName: 'getWmkLoginOptions',
    });
  });

  it('preserves RPC function name and argument order', async () => {
    const calls: unknown[][] = [];
    let success: ((value: unknown) => void) | undefined;
    let failure: ((error: unknown) => void) | undefined;
    const runner: Record<string, unknown> = {
      withSuccessHandler(callback: (value: unknown) => void) { success = callback; return this; },
      withFailureHandler(callback: (error: unknown) => void) { failure = callback; return this; },
      getDashboardDocuments(...args: unknown[]) { calls.push(args); success?.({ success: true }); },
    };
    window.google = { script: { run: runner as never } };

    await expect(gasCall('getDashboardDocuments', 'session-token')).resolves.toEqual({ success: true });
    expect(calls).toEqual([['session-token']]);
    expect(failure).toBeDefined();
  });

  it('normalizes Apps Script failures without retrying a non-idempotent request', async () => {
    let failure: ((error: unknown) => void) | undefined;
    const mutation = vi.fn();
    const runner: Record<string, unknown> = {
      withSuccessHandler() { return this; },
      withFailureHandler(callback: (error: unknown) => void) { failure = callback; return this; },
      saveStampedDocument: mutation,
    };
    window.google = { script: { run: runner as never } };

    const pending = gasCall('saveStampedDocument', { sessionToken: 't' });
    failure?.(new Error('save failed'));
    await expect(pending).rejects.toBeInstanceOf(GasRpcError);
    expect(mutation).toHaveBeenCalledTimes(1);
  });
});
