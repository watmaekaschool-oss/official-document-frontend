export interface GasRunner {
  withSuccessHandler(callback: (value: unknown) => void): GasRunner;
  withFailureHandler(callback: (error: unknown) => void): GasRunner;
  [functionName: string]: unknown;
}

export class GasRpcError extends Error {
  readonly functionName: string;
  readonly causeValue: unknown;

  constructor(functionName: string, message: string, causeValue?: unknown) {
    super(message);
    this.name = 'GasRpcError';
    this.functionName = functionName;
    this.causeValue = causeValue;
  }
}

export function gasCall<T>(functionName: string, ...args: unknown[]): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const runner = window.google?.script?.run;
    if (!runner) {
      reject(new GasRpcError(functionName, 'หน้านี้ต้องเปิดผ่านลิงก์ Google Apps Script Web App'));
      return;
    }

    const request = runner
      .withSuccessHandler((value) => resolve(value as T))
      .withFailureHandler((error) => {
        const message = error instanceof Error ? error.message : String(error || 'เกิดข้อผิดพลาดจาก Google Apps Script');
        reject(new GasRpcError(functionName, message, error));
      });
    const endpoint = request[functionName];
    if (typeof endpoint !== 'function') {
      reject(new GasRpcError(functionName, `ไม่พบ Backend function: ${functionName}`));
      return;
    }

    try {
      (endpoint as (...parameters: unknown[]) => void).apply(request, args);
    } catch (error) {
      reject(new GasRpcError(functionName, error instanceof Error ? error.message : String(error), error));
    }
  });
}
