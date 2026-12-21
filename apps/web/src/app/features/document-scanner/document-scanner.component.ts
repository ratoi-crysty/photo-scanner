import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  resource,
  ResourceRef,
  signal,
  Signal,
  WritableSignal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleChange, MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CornerEditorComponent } from './components/corner-editor/corner-editor.component';
import { ScanPreviewComponent } from './components/scan-preview/scan-preview.component';
import { QuarterTurns, Quad, ScanFilter, ScannedDocument } from './models';
import { ScanEngineService } from './services/scan-engine.service';
import { canvasToBlob, decodeImage } from './utils/canvas.utils';
import { fullImageQuad } from './utils/quad.utils';

/** Larger photos are shrunk on load: plenty for a readable page, and keeps OpenCV memory in check. */
const SOURCE_MAX_SIDE = 4096;
const JPEG_QUALITY = 0.92;

type ScanStep = 'adjust' | 'review';

interface FilterOption {
  value: ScanFilter;
  label: string;
  icon: string;
}

const FILTER_OPTIONS: readonly FilterOption[] = [
  { value: 'original', label: 'Original', icon: 'image' },
  { value: 'grayscale', label: 'Grayscale', icon: 'filter_b_and_w' },
  { value: 'blackAndWhite', label: 'Black & white', icon: 'contrast' },
];

interface ExtractParams {
  image: HTMLCanvasElement;
  quad: Quad;
}

interface RenderParams {
  page: HTMLCanvasElement;
  filter: ScanFilter;
  rotation: QuarterTurns;
}

interface PreviewSource {
  page: HTMLCanvasElement | undefined;
  rendered: HTMLCanvasElement | undefined;
}

function isScanFilter(value: unknown): value is ScanFilter {
  return FILTER_OPTIONS.some((option: FilterOption): boolean => option.value === value);
}

/**
 * CamScanner-style scanner for one photo: finds the document, lets the user adjust
 * the corners, flattens the page, then offers filters and rotation.
 *
 * Emits `completed` when the user saves; storing the file is the caller's job.
 */
@Component({
  selector: 'app-document-scanner',
  imports: [
    CornerEditorComponent,
    ScanPreviewComponent,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './document-scanner.component.html',
  styleUrl: './document-scanner.component.scss',
})
export class DocumentScannerComponent {
  /** The photo to scan. A new value starts over. */
  readonly source = input.required<Blob>();
  readonly completed = output<ScannedDocument>();

  private readonly engine: ScanEngineService = inject(ScanEngineService);

  protected readonly filterOptions: readonly FilterOption[] = FILTER_OPTIONS;

  protected readonly image: ResourceRef<HTMLCanvasElement | undefined> = resource({
    params: (): Blob => this.source(),
    loader: ({ params }: { params: Blob }): Promise<HTMLCanvasElement> => decodeImage(params, SOURCE_MAX_SIDE),
  });

  protected readonly detection: ResourceRef<Quad | undefined> = resource({
    params: (): HTMLCanvasElement | undefined => this.image.value(),
    loader: ({ params }: { params: HTMLCanvasElement }): Promise<Quad | undefined> => this.engine.detectDocument(params),
  });

  /** The frame being edited: the detected document, else the whole photo. */
  protected readonly quad: WritableSignal<Quad | undefined> = linkedSignal((): Quad | undefined => {
    const image: HTMLCanvasElement | undefined = this.image.value();
    return image === undefined ? undefined : (this.detection.value() ?? fullImageQuad(image));
  });

  /** Set by "Crop": the frame the page was cut with. */
  private readonly croppedWith: WritableSignal<Quad | undefined> = linkedSignal({
    source: this.source,
    computation: (): Quad | undefined => undefined,
  });

  protected readonly step: Signal<ScanStep> = computed((): ScanStep => (this.croppedWith() === undefined ? 'adjust' : 'review'));

  protected readonly filter: WritableSignal<ScanFilter> = signal<ScanFilter>('original');

  protected readonly rotation: WritableSignal<QuarterTurns> = linkedSignal({
    source: this.croppedWith,
    computation: (): QuarterTurns => 0,
  });

  private readonly extraction: ResourceRef<HTMLCanvasElement | undefined> = resource({
    params: (): ExtractParams | undefined => {
      const image: HTMLCanvasElement | undefined = this.image.value();
      const quad: Quad | undefined = this.croppedWith();
      return image === undefined || quad === undefined ? undefined : { image, quad };
    },
    loader: ({ params }: { params: ExtractParams }): Promise<HTMLCanvasElement> =>
      this.engine.extractDocument(params.image, params.quad),
  });

  private readonly rendered: ResourceRef<HTMLCanvasElement | undefined> = resource({
    params: (): RenderParams | undefined => {
      const page: HTMLCanvasElement | undefined = this.extraction.value();
      return page === undefined ? undefined : { page, filter: this.filter(), rotation: this.rotation() };
    },
    loader: ({ params }: { params: RenderParams }): Promise<HTMLCanvasElement> =>
      this.engine.renderDocument(params.page, { filter: params.filter, rotation: params.rotation }),
  });

  /** The last rendered page, kept on screen while a new filter or rotation renders. */
  protected readonly preview: Signal<HTMLCanvasElement | undefined> = linkedSignal<PreviewSource, HTMLCanvasElement | undefined>({
    source: (): PreviewSource => ({ page: this.extraction.value(), rendered: this.rendered.value() }),
    computation: (
      current: PreviewSource,
      previous?: { source: PreviewSource; value: HTMLCanvasElement | undefined },
    ): HTMLCanvasElement | undefined => {
      const samePage: boolean = current.page !== undefined && previous?.source.page === current.page;
      return current.rendered ?? (samePage ? previous?.value : undefined);
    },
  });

  private readonly saving: WritableSignal<boolean> = signal(false);

  protected readonly busy: Signal<boolean> = computed(
    (): boolean =>
      this.image.isLoading() ||
      this.detection.isLoading() ||
      this.extraction.isLoading() ||
      this.rendered.isLoading() ||
      this.saving(),
  );

  protected readonly errorMessage: Signal<string | undefined> = computed((): string | undefined => {
    const error: Error | undefined =
      this.image.error() ?? this.detection.error() ?? this.extraction.error() ?? this.rendered.error();
    return error?.message;
  });

  protected readonly hint: Signal<string> = computed((): string => {
    if (this.detection.isLoading()) {
      return 'Looking for the document…';
    }
    if (this.detection.status() === 'resolved' && this.detection.value() === undefined) {
      return 'No document found. Drag the corners to frame it.';
    }
    return 'Drag the corners to fit the document edges.';
  });

  protected useDetected(): void {
    const detected: Quad | undefined = this.detection.value();
    if (detected !== undefined) {
      this.quad.set(detected);
    }
  }

  protected useFullImage(): void {
    const image: HTMLCanvasElement | undefined = this.image.value();
    if (image !== undefined) {
      this.quad.set(fullImageQuad(image));
    }
  }

  protected crop(): void {
    this.croppedWith.set(this.quad());
  }

  protected backToAdjust(): void {
    this.croppedWith.set(undefined);
  }

  protected selectFilter(change: MatButtonToggleChange): void {
    if (isScanFilter(change.value)) {
      this.filter.set(change.value);
    }
  }

  protected rotate(clockwise: boolean): void {
    this.rotation.update((turns: QuarterTurns): QuarterTurns => ((turns + (clockwise ? 1 : 3)) % 4) as QuarterTurns);
  }

  protected async save(): Promise<void> {
    const page: HTMLCanvasElement | undefined = this.rendered.value();
    if (page === undefined) {
      return;
    }
    // Pure black & white compresses far better (and stays crisp) as PNG.
    const asPng: boolean = this.filter() === 'blackAndWhite';
    this.saving.set(true);
    try {
      const blob: Blob = await canvasToBlob(page, asPng ? 'image/png' : 'image/jpeg', JPEG_QUALITY);
      this.completed.emit({ blob, extension: asPng ? 'png' : 'jpg' });
    } finally {
      this.saving.set(false);
    }
  }
}
