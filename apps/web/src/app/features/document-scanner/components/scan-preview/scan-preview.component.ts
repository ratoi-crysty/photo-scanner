import { ChangeDetectionStrategy, Component, effect, ElementRef, input, Signal, viewChild } from '@angular/core';
import { copyCanvasInto } from '../../utils/canvas.utils';

/** Displays a rendered page, scaled to fit. */
@Component({
  selector: 'app-scan-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './scan-preview.component.html',
  styleUrl: './scan-preview.component.scss',
})
export class ScanPreviewComponent {
  readonly page = input.required<HTMLCanvasElement>();

  private readonly canvas: Signal<ElementRef<HTMLCanvasElement>> = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  constructor() {
    effect((): void => copyCanvasInto(this.page(), this.canvas().nativeElement));
  }
}
