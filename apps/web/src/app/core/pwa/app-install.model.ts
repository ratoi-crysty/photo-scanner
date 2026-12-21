/** The browser offers its own install dialog (Chromium on desktop and Android). */
export interface PromptInstallOption {
  kind: 'prompt';
}

/** No install dialog is available here, but the user can install from the browser menu (Safari, Firefox Android). */
export interface ManualInstallOption {
  kind: 'manual';
  instructions: string;
}

/** Already installed, running inside the installed app, or not installable in this browser. */
export interface NoInstallOption {
  kind: 'none';
}

export type InstallOption = PromptInstallOption | ManualInstallOption | NoInstallOption;

export type InstallResult = 'accepted' | 'dismissed' | 'unavailable';
