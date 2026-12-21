/** A file the user picked, already read into memory. */
export interface PickedFile {
  /** File name without any directory part, e.g. `receipt.jpg`. */
  name: string;
  blob: Blob;
}

export interface SaveFileRequest {
  /** Proposed file name, including extension, e.g. `receipt-scan.jpg`. */
  suggestedName: string;
  blob: Blob;
}

/**
 * `saved`: the platform accepted the file (for a plain browser download, this only
 * means the download was handed to the browser).
 * `cancelled`: the user dismissed the save dialog.
 */
export type SaveOutcome = 'saved' | 'cancelled';
