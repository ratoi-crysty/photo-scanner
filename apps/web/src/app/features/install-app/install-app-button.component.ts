import { ChangeDetectionStrategy, Component, computed, DOCUMENT, inject, Signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppInstallService, InstallOption, InstallResult } from '../../core/pwa';

/** "Install app" button; hidden when the app is installed or cannot be installed. */
@Component({
  selector: 'app-install-app-button',
  imports: [MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './install-app-button.component.html',
  styleUrl: './install-app-button.component.scss',
})
export class InstallAppButtonComponent {
  private readonly installer: AppInstallService = inject(AppInstallService);
  private readonly snackBar: MatSnackBar = inject(MatSnackBar);

  protected readonly option: Signal<InstallOption> = this.installer.option;
  protected readonly visible: Signal<boolean> = computed((): boolean => this.option().kind !== 'none');

  /** Phone/tablet vs. desktop icon; the pointer type does not change during a session. */
  protected readonly icon: string =
    inject(DOCUMENT).defaultView?.matchMedia('(pointer: coarse)').matches === true ? 'install_mobile' : 'install_desktop';

  protected async install(): Promise<void> {
    const option: InstallOption = this.option();
    if (option.kind === 'manual') {
      this.snackBar.open(`To install: ${option.instructions}`, 'OK', { duration: 10_000 });
      return;
    }
    const result: InstallResult = await this.installer.install();
    if (result === 'accepted') {
      this.snackBar.open('Photo Scanner is being installed', undefined, { duration: 3000 });
    }
  }
}
