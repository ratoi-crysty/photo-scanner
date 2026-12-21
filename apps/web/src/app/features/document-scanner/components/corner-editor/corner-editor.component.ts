import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  input,
  model,
  signal,
  Signal,
  viewChild,
} from '@angular/core';
import { Corner, CORNERS, Point, Quad, Size } from '../../models';
import { copyCanvasInto } from '../../utils/canvas.utils';
import { clampPoint } from '../../utils/quad.utils';

interface CornerHandle {
  corner: Corner;
  label: string;
  leftPercent: number;
  topPercent: number;
}

const CORNER_LABELS: Record<Corner, string> = {
  topLeft: 'Top-left corner',
  topRight: 'Top-right corner',
  bottomRight: 'Bottom-right corner',
  bottomLeft: 'Bottom-left corner',
};

/** Arrow-key nudge, as a share of the image's longer side. */
const KEYBOARD_STEP_RATIO = 0.005;

const ARROW_DIRECTIONS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/** Shows the photo with a draggable four-corner frame (mouse, touch or arrow keys). */
@Component({
  selector: 'app-corner-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './corner-editor.component.html',
  styleUrl: './corner-editor.component.scss',
})
export class CornerEditorComponent {
  readonly image = input.required<HTMLCanvasElement>();
  readonly quad = model.required<Quad>();

  private readonly canvas: Signal<ElementRef<HTMLCanvasElement>> = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly stage: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>('stage');
  protected readonly dragging = signal<Corner | undefined>(undefined);

  private readonly size: Signal<Size> = computed((): Size => ({ width: this.image().width, height: this.image().height }));

  protected readonly aspectRatio: Signal<number> = computed((): number => this.size().width / this.size().height);

  protected readonly viewBox: Signal<string> = computed((): string => `0 0 ${this.size().width} ${this.size().height}`);

  protected readonly outline: Signal<string> = computed((): string =>
    CORNERS.map((corner: Corner): string => `${this.quad()[corner].x},${this.quad()[corner].y}`).join(' '),
  );

  /** Whole image minus the quad (even-odd fill), to dim what will be cut away. */
  protected readonly shade: Signal<string> = computed((): string => {
    const { width, height }: Size = this.size();
    const frame: string = CORNERS.map((corner: Corner): string => `${this.quad()[corner].x} ${this.quad()[corner].y}`).join('L');
    return `M0 0H${width}V${height}H0Z M${frame}Z`;
  });

  protected readonly handles: Signal<CornerHandle[]> = computed((): CornerHandle[] =>
    CORNERS.map(
      (corner: Corner): CornerHandle => ({
        corner,
        label: CORNER_LABELS[corner],
        leftPercent: (this.quad()[corner].x / this.size().width) * 100,
        topPercent: (this.quad()[corner].y / this.size().height) * 100,
      }),
    ),
  );

  constructor() {
    effect((): void => copyCanvasInto(this.image(), this.canvas().nativeElement));
  }

  protected startDrag(event: PointerEvent, corner: Corner): void {
    const handle: HTMLElement = event.currentTarget as HTMLElement; // a listener's currentTarget is its element
    handle.setPointerCapture(event.pointerId);
    handle.focus();
    this.dragging.set(corner);
    event.preventDefault();
  }

  protected drag(event: PointerEvent): void {
    const corner: Corner | undefined = this.dragging();
    if (corner === undefined) {
      return;
    }
    const bounds: DOMRect = this.stage().nativeElement.getBoundingClientRect();
    this.moveCorner(corner, {
      x: ((event.clientX - bounds.left) / bounds.width) * this.size().width,
      y: ((event.clientY - bounds.top) / bounds.height) * this.size().height,
    });
  }

  protected endDrag(): void {
    this.dragging.set(undefined);
  }

  protected nudge(event: KeyboardEvent, corner: Corner): void {
    const direction: Point | undefined = ARROW_DIRECTIONS[event.key];
    if (direction === undefined) {
      return;
    }
    event.preventDefault();
    const step: number = Math.max(1, Math.max(this.size().width, this.size().height) * KEYBOARD_STEP_RATIO);
    const current: Point = this.quad()[corner];
    this.moveCorner(corner, { x: current.x + direction.x * step, y: current.y + direction.y * step });
  }

  private moveCorner(corner: Corner, point: Point): void {
    this.quad.update((quad: Quad): Quad => ({ ...quad, [corner]: clampPoint(point, this.size()) }));
  }
}
