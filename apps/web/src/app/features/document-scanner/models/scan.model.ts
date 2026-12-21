export type ScanFilter = 'original' | 'grayscale' | 'blackAndWhite';

/** Number of clockwise quarter turns: 0, 1, 2 or 3. */
export type QuarterTurns = 0 | 1 | 2 | 3;

/** What the scanner hands back when the user accepts a scan. */
export interface ScannedDocument {
  blob: Blob;
  /** Extension matching `blob.type`, without the dot, e.g. `jpg`. */
  extension: string;
}
