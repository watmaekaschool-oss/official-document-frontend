const inFlightRequests = new Map<string, Promise<unknown>>();

export function dedupeRequest<T>(key: string, request: () => Promise<T>): Promise<T> {
  const existing = inFlightRequests.get(key);
  if (existing) return existing as Promise<T>;
  const pending = request().finally(() => {
    if (inFlightRequests.get(key) === pending) inFlightRequests.delete(key);
  });
  inFlightRequests.set(key, pending);
  return pending;
}
