import type { GasRunner } from '../services/gas/gasRpc';

export interface WmkBootstrapConfig {
  name: string;
  version: string;
  frontendVersion: string;
  webAppUrl: string;
}

declare global {
  interface Window {
    google?: { script?: { run?: GasRunner } };
    APP_BOOTSTRAP?: WmkBootstrapConfig;
    WMK_STUDENTS_IMAGE_URL?: string;
    WMK_SCHOOL_LOGO_URL?: string;
    WMK_UI_RELEASE?: string;
  }
}

export {};
