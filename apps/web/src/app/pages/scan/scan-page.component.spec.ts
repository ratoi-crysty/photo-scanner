import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FileSystemService, PickedFile, SaveFileRequest, SaveOutcome } from '../../core/file-system';
import { DocumentScannerComponent, ScannedDocument } from '../../features/document-scanner';
import { ScanPageComponent } from './scan-page.component';

/** In-memory adapter: the seam lets the page be tested without real dialogs. */
class FakeFileSystemService extends FileSystemService {
  nextPick: PickedFile | undefined;
  readonly saved: SaveFileRequest[] = [];

  openImage(): Promise<PickedFile | undefined> {
    return Promise.resolve(this.nextPick);
  }

  saveFile(request: SaveFileRequest): Promise<SaveOutcome> {
    this.saved.push(request);
    return Promise.resolve('saved');
  }
}

/** Stands in for the real scanner, which needs OpenCV and canvas support. */
@Component({ selector: 'app-document-scanner', template: '' })
class FakeDocumentScannerComponent {
  readonly source = input.required<Blob>();
  readonly completed = output<ScannedDocument>();
}

describe('ScanPageComponent', () => {
  let fixture: ComponentFixture<ScanPageComponent>;
  let fileSystem: FakeFileSystemService;

  beforeEach(async () => {
    fileSystem = new FakeFileSystemService();
    TestBed.configureTestingModule({
      imports: [ScanPageComponent],
      providers: [{ provide: FileSystemService, useValue: fileSystem }],
    });
    TestBed.overrideComponent(ScanPageComponent, {
      remove: { imports: [DocumentScannerComponent] },
      add: { imports: [FakeDocumentScannerComponent] },
    });
    fixture = TestBed.createComponent(ScanPageComponent);
    await fixture.whenStable();
  });

  function clickButton(text: string): void {
    const button: HTMLButtonElement | undefined = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((element: HTMLButtonElement): boolean => element.textContent?.includes(text) ?? false);
    if (button === undefined) {
      throw new Error(`No button "${text}"`);
    }
    button.click();
  }

  function scanner(): FakeDocumentScannerComponent | undefined {
    return fixture.debugElement.query(By.directive(FakeDocumentScannerComponent))?.componentInstance;
  }

  it('stays on the empty state when the user cancels the picker', async () => {
    clickButton('Open photo');
    await fixture.whenStable();
    expect(scanner()).toBeUndefined();
  });

  it('hands the picked photo to the scanner', async () => {
    const blob = new Blob(['x'], { type: 'image/jpeg' });
    fileSystem.nextPick = { name: 'receipt.jpg', blob };

    clickButton('Open photo');
    await fixture.whenStable();

    expect(scanner()?.source()).toBe(blob);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('receipt.jpg');
  });

  it('saves the scan next to the original name', async () => {
    fileSystem.nextPick = { name: 'receipt.photo.jpg', blob: new Blob(['x']) };
    clickButton('Open photo');
    await fixture.whenStable();

    const result = new Blob(['scan'], { type: 'image/png' });
    scanner()?.completed.emit({ blob: result, extension: 'png' });
    await fixture.whenStable();

    expect(fileSystem.saved).toEqual([{ suggestedName: 'receipt.photo-scan.png', blob: result }]);
  });
});
