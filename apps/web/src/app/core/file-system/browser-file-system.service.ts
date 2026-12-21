import { DOCUMENT, inject, Injectable } from '@angular/core';
import { PickedFile, SaveFileRequest, SaveOutcome } from './file-system.model';
import { FileSystemService } from './file-system.service';

/** Subset of the File System Access API (Chromium only; not in TypeScript's DOM lib). */
interface SaveFilePickerType {
  description: string;
  accept: Record<string, string[]>;
}

interface SaveFilePickerOptions {
  suggestedName: string;
  types?: SaveFilePickerType[];
}

interface WritableFileStream {
  write(data: Blob): Promise<void>;
  close(): Promise<void>;
}

interface SaveFileHandle {
  createWritable(): Promise<WritableFileStream>;
}

interface WindowWithSavePicker extends Window {
  showSaveFilePicker(options: SaveFilePickerOptions): Promise<SaveFileHandle>;
}

function hasSavePicker(view: Window): view is WindowWithSavePicker {
  return 'showSaveFilePicker' in view;
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

function pickerTypesFor(request: SaveFileRequest): SaveFilePickerType[] | undefined {
  const extension: string | undefined = /\.[^.]+$/.exec(request.suggestedName)?.[0];
  if (extension === undefined || request.blob.type === '') {
    return undefined;
  }
  return [{ description: 'Scanned document', accept: { [request.blob.type]: [extension] } }];
}

/** Adapter for a plain web browser: a file input to open, the save picker or a download link to save. */
@Injectable()
export class BrowserFileSystemService extends FileSystemService {
  private readonly document: Document = inject(DOCUMENT);

  openImage(): Promise<PickedFile | undefined> {
    return new Promise<PickedFile | undefined>((resolve: (file: PickedFile | undefined) => void): void => {
      const input: HTMLInputElement = this.document.createElement('input');
      input.type = 'file';
      // On phones this also offers the camera.
      input.accept = 'image/*';
      input.addEventListener(
        'change',
        (): void => {
          const file: File | undefined = input.files?.[0];
          resolve(file === undefined ? undefined : { name: file.name, blob: file });
        },
        { once: true },
      );
      input.addEventListener('cancel', (): void => resolve(undefined), { once: true });
      input.click();
    });
  }

  async saveFile(request: SaveFileRequest): Promise<SaveOutcome> {
    const view: Window | null = this.document.defaultView;
    if (view !== null && hasSavePicker(view)) {
      return this.saveWithPicker(view, request);
    }
    this.download(request);
    return 'saved';
  }

  private async saveWithPicker(view: WindowWithSavePicker, request: SaveFileRequest): Promise<SaveOutcome> {
    let handle: SaveFileHandle;
    try {
      handle = await view.showSaveFilePicker({
        suggestedName: request.suggestedName,
        types: pickerTypesFor(request),
      });
    } catch (error: unknown) {
      if (isAbortError(error)) {
        return 'cancelled';
      }
      throw error;
    }
    const stream: WritableFileStream = await handle.createWritable();
    await stream.write(request.blob);
    await stream.close();
    return 'saved';
  }

  private download(request: SaveFileRequest): void {
    const url: string = URL.createObjectURL(request.blob);
    const link: HTMLAnchorElement = this.document.createElement('a');
    link.href = url;
    link.download = request.suggestedName;
    link.click();
    // Give the browser a moment to start the download before releasing the blob.
    setTimeout((): void => URL.revokeObjectURL(url), 10_000);
  }
}
