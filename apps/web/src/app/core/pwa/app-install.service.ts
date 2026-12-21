import { computed, DestroyRef, DOCUMENT, inject, Injectable, signal, Signal, WritableSignal } from '@angular/core';
import { InstallOption, InstallResult } from './app-install.model';

/** Chromium's install-prompt event; not part of TypeScript's DOM lib. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<InstallChoice>;
}

interface InstallChoice {
  outcome: 'accepted' | 'dismissed';
}

interface NavigatorWithStandalone extends Navigator {
  /** iOS Safari: true when launched from the home screen. */
  standalone?: boolean;
}

function isBeforeInstallPromptEvent(event: Event): event is BeforeInstallPromptEvent {
  return 'prompt' in event && typeof event.prompt === 'function';
}

function isRunningInstalled(view: Window): boolean {
  const navigator: NavigatorWithStandalone = view.navigator;
  return view.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

/**
 * Browsers that can install the app but never fire `beforeinstallprompt`.
 * Wrappers (Tauri, Capacitor, Electron) and in-app web views match none of these.
 */
function manualInstructions(navigator: Navigator): string | undefined {
  const userAgent: string = navigator.userAgent;
  // iPadOS reports itself as a Mac, but has a touch screen.
  const isIos: boolean = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && navigator.maxTouchPoints > 1);
  const hasSafariToken: boolean = /Safari\//.test(userAgent);
  if (isIos && hasSafariToken) {
    return 'Tap the Share button, then “Add to Home Screen”.';
  }
  if (/Macintosh/.test(userAgent) && hasSafariToken && !/Chrome|Chromium|Edg|Firefox|OPR/.test(userAgent)) {
    return 'In Safari, choose File › Add to Dock.';
  }
  if (/Android/.test(userAgent) && /Firefox\//.test(userAgent)) {
    return 'Open the browser menu (⋮) and choose “Install”.';
  }
  return undefined;
}

/**
 * Tells the UI whether and how the app can be installed, and runs the install.
 * Listens from app start (see `providePwa()`), because `beforeinstallprompt`
 * can fire before any component that needs it exists.
 */
@Injectable({ providedIn: 'root' })
export class AppInstallService {
  private readonly deferredPrompt: WritableSignal<BeforeInstallPromptEvent | undefined> = signal<
    BeforeInstallPromptEvent | undefined
  >(undefined);
  private readonly installed: WritableSignal<boolean> = signal(false);
  private readonly instructions: string | undefined;

  readonly option: Signal<InstallOption> = computed((): InstallOption => {
    if (this.installed()) {
      return { kind: 'none' };
    }
    if (this.deferredPrompt() !== undefined) {
      return { kind: 'prompt' };
    }
    return this.instructions === undefined ? { kind: 'none' } : { kind: 'manual', instructions: this.instructions };
  });

  constructor() {
    const view: Window | null = inject(DOCUMENT).defaultView;
    this.instructions = view === null ? undefined : manualInstructions(view.navigator);
    if (view === null) {
      return;
    }
    this.installed.set(isRunningInstalled(view));

    const onPrompt = (event: Event): void => {
      if (isBeforeInstallPromptEvent(event)) {
        // Suppress the browser's own mini-infobar; the app shows an install button instead.
        event.preventDefault();
        this.deferredPrompt.set(event);
      }
    };
    const onInstalled = (): void => {
      this.installed.set(true);
      this.deferredPrompt.set(undefined);
    };
    view.addEventListener('beforeinstallprompt', onPrompt);
    view.addEventListener('appinstalled', onInstalled);
    inject(DestroyRef).onDestroy((): void => {
      view.removeEventListener('beforeinstallprompt', onPrompt);
      view.removeEventListener('appinstalled', onInstalled);
    });
  }

  /** Shows the browser's install dialog. Only meaningful when `option().kind === 'prompt'`. */
  async install(): Promise<InstallResult> {
    const prompt: BeforeInstallPromptEvent | undefined = this.deferredPrompt();
    if (prompt === undefined) {
      return 'unavailable';
    }
    // A prompt event can be used only once; the browser fires a new one if installing is still possible.
    this.deferredPrompt.set(undefined);
    await prompt.prompt();
    const choice: InstallChoice = await prompt.userChoice;
    return choice.outcome;
  }
}
