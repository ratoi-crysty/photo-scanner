import { TestBed } from '@angular/core/testing';
import { AppInstallService } from './app-install.service';

interface FakePromptEvent extends Event {
  prompt: ReturnType<typeof vi.fn>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function promptEvent(outcome: 'accepted' | 'dismissed'): FakePromptEvent {
  return Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn((): Promise<void> => Promise.resolve()),
    userChoice: Promise.resolve({ outcome }),
  });
}

function stubDisplayMode(standalone: boolean): void {
  vi.stubGlobal('matchMedia', (query: string): Pick<MediaQueryList, 'matches'> => ({
    matches: standalone && query === '(display-mode: standalone)',
  }));
}

describe('AppInstallService', () => {
  beforeEach(() => stubDisplayMode(false));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('offers nothing until the browser allows installing', () => {
    expect(TestBed.inject(AppInstallService).option()).toEqual({ kind: 'none' });
  });

  it('offers the browser prompt and reports the user choice', async () => {
    const service: AppInstallService = TestBed.inject(AppInstallService);
    const event: FakePromptEvent = promptEvent('accepted');
    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(service.option()).toEqual({ kind: 'prompt' });
    expect(await service.install()).toBe('accepted');
    expect(event.prompt).toHaveBeenCalledOnce();
    // A prompt can only be used once.
    expect(await service.install()).toBe('unavailable');
  });

  it('hides the option once installed', () => {
    const service: AppInstallService = TestBed.inject(AppInstallService);
    window.dispatchEvent(promptEvent('accepted'));
    window.dispatchEvent(new Event('appinstalled'));
    expect(service.option()).toEqual({ kind: 'none' });
  });

  it('offers nothing when already running as the installed app', () => {
    stubDisplayMode(true);
    const service: AppInstallService = TestBed.inject(AppInstallService);
    window.dispatchEvent(promptEvent('accepted'));
    expect(service.option()).toEqual({ kind: 'none' });
  });

  it('gives manual instructions on iPhone Safari', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    );
    expect(TestBed.inject(AppInstallService).option()).toEqual({
      kind: 'manual',
      instructions: 'Tap the Share button, then “Add to Home Screen”.',
    });
  });
});
