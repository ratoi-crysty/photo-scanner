import { ChangeDetectionStrategy, Component, computed, inject, signal, Signal, WritableSignal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FileSystemService, PickedFile, SaveOutcome } from '../../core/file-system';
import { DocumentScannerComponent, ScannedDocument } from '../../features/document-scanner';

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

/** `receipt.photo.jpg` → `receipt.photo` */
function baseName(fileName: string): string {
  const dot: number = fileName.lastIndexOf('.');
  return dot > 0 ? fileName.slice(0, dot) : fileName;
}

/** Pick a photo, scan it, save the result: everything goes through `FileSystemService`. */
@Component({
  selector: 'app-scan-page',
  imports: [DocumentScannerComponent, MatButtonModule, MatCardModule, MatIconModule, MatTooltipModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './scan-page.component.html',
  styleUrl: './scan-page.component.scss',
})
export class ScanPageComponent {
  private readonly fileSystem: FileSystemService = inject(FileSystemService);
  private readonly snackBar: MatSnackBar = inject(MatSnackBar);

  protected readonly photo: WritableSignal<PickedFile | undefined> = signal<PickedFile | undefined>(undefined);
  protected readonly photoBlob: Signal<Blob | undefined> = computed((): Blob | undefined => this.photo()?.blob);

  protected async openPhoto(): Promise<void> {
    try {
      const picked: PickedFile | undefined = await this.fileSystem.openImage();
      if (picked !== undefined) {
        this.photo.set(picked);
      }
    } catch (error: unknown) {
      this.snackBar.open(`Could not open the image: ${errorText(error)}`, 'Dismiss');
    }
  }

  protected close(): void {
    this.photo.set(undefined);
  }

  protected async save(scan: ScannedDocument): Promise<void> {
    const name: string = baseName(this.photo()?.name ?? 'document');
    try {
      const outcome: SaveOutcome = await this.fileSystem.saveFile({
        suggestedName: `${name}-scan.${scan.extension}`,
        blob: scan.blob,
      });
      if (outcome === 'saved') {
        this.snackBar.open('Scan saved', undefined, { duration: 3000 });
      }
    } catch (error: unknown) {
      this.snackBar.open(`Could not save the scan: ${errorText(error)}`, 'Dismiss');
    }
  }
}
