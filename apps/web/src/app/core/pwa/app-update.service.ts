import { DestroyRef, DOCUMENT, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSnackBar, MatSnackBarRef, TextOnlySnackBar } from '@angular/material/snack-bar';
import { SwUpdate, VersionEvent, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';

function isVersionReady(event: VersionEvent): event is VersionReadyEvent {
  return event.type === 'VERSION_READY';
}

/**
 * Offers a reload when the service worker has downloaded a new version.
 * The reload is the user's choice, so a scan in progress is never lost.
 */
@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private readonly swUpdate: SwUpdate = inject(SwUpdate);
  private readonly snackBar: MatSnackBar = inject(MatSnackBar);
  private readonly document: Document = inject(DOCUMENT);
  private readonly destroyRef: DestroyRef = inject(DestroyRef);

  watch(): void {
    if (!this.swUpdate.isEnabled) {
      return;
    }
    this.swUpdate.versionUpdates
      .pipe(filter(isVersionReady), takeUntilDestroyed(this.destroyRef))
      .subscribe((): void => this.offerReload('A new version of Photo Scanner is available.'));
    this.swUpdate.unrecoverable
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((): void => this.offerReload('Photo Scanner needs to reload to keep working.'));
  }

  private offerReload(message: string): void {
    const ref: MatSnackBarRef<TextOnlySnackBar> = this.snackBar.open(message, 'Reload');
    ref.onAction().subscribe((): void => this.document.location.reload());
  }
}
