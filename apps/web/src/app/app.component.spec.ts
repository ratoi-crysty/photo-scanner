import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(() => vi.stubGlobal('matchMedia', (): Pick<MediaQueryList, 'matches'> => ({ matches: false })));
  afterEach(() => vi.unstubAllGlobals());

  it('renders the app title in the toolbar', async () => {
    TestBed.configureTestingModule({ imports: [AppComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('mat-toolbar')?.textContent).toContain('Photo Scanner');
  });
});
