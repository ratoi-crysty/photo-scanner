import { PickedFile, SaveFileRequest, SaveOutcome } from './file-system.model';

/**
 * The app's only way to talk to the device's files.
 *
 * Inject this abstract class; never touch `<input type="file">`, download links or
 * a native bridge directly. Each host (plain browser, Tauri, Capacitor, Electron)
 * supplies its own adapter through `provideFileSystem()`.
 *
 * Errors: both methods reject only on real failures (permissions, I/O).
 * A user dismissing a dialog is not an error.
 */
export abstract class FileSystemService {
  /** Asks the user for one image. Resolves `undefined` if the user cancels. */
  abstract openImage(): Promise<PickedFile | undefined>;

  /** Asks the platform to store `request.blob`, letting the user pick a location where the platform supports it. */
  abstract saveFile(request: SaveFileRequest): Promise<SaveOutcome>;
}
