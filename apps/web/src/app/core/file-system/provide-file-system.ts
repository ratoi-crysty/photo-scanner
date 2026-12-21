import { Provider } from '@angular/core';
import { BrowserFileSystemService } from './browser-file-system.service';
import { FileSystemService } from './file-system.service';

/**
 * Binds `FileSystemService` to the adapter for the current host.
 *
 * Only the browser adapter exists today. When the app is wrapped (Tauri is the
 * preferred target), add an adapter next to this file, e.g. `TauriFileSystemService`
 * built on `@tauri-apps/plugin-dialog` + `@tauri-apps/plugin-fs`, and choose it here
 * (for Tauri, `'__TAURI_INTERNALS__' in window`). Nothing else in the app changes.
 */
export function provideFileSystem(): Provider[] {
  return [{ provide: FileSystemService, useClass: BrowserFileSystemService }];
}
