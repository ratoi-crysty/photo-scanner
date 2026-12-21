import { DOCUMENT, inject, Injectable } from '@angular/core';
import { OpenCv } from '../models';

/** Served by the build from jscanify's bundled copy (see `rspack.config.ts`). */
const OPENCV_SCRIPT_PATH = 'vendor/opencv/opencv.js';

/**
 * Wraps the OpenCV module. Never resolve a promise with `cv` itself: the Emscripten
 * module has a `then` method, so a promise would try to adopt it and never settle.
 */
export interface OpenCvRuntime {
  cv: OpenCv;
}

interface WindowWithOpenCv extends Window {
  cv?: OpenCv;
}

/** Loads OpenCV.js once, on first use. jscanify reads it from `window.cv`. */
@Injectable({ providedIn: 'root' })
export class OpenCvLoaderService {
  private readonly document: Document = inject(DOCUMENT);
  private loading: Promise<OpenCvRuntime> | undefined;

  load(): Promise<OpenCvRuntime> {
    this.loading ??= this.injectScript().catch((error: unknown): never => {
      // Allow a retry after a failed load (e.g. flaky network).
      this.loading = undefined;
      throw error;
    });
    return this.loading;
  }

  private injectScript(): Promise<OpenCvRuntime> {
    return new Promise<OpenCvRuntime>(
      (resolve: (runtime: OpenCvRuntime) => void, reject: (error: Error) => void): void => {
        const view: WindowWithOpenCv | null = this.document.defaultView;
        if (view === null) {
          reject(new Error('OpenCV needs a browser window.'));
          return;
        }
        const script: HTMLScriptElement = this.document.createElement('script');
        script.src = new URL(OPENCV_SCRIPT_PATH, this.document.baseURI).href;
        script.async = true;
        script.onerror = (): void => {
          script.remove();
          reject(new Error('Could not load the scanner engine (OpenCV).'));
        };
        script.onload = (): void => {
          const cv: OpenCv | undefined = view.cv;
          if (cv === undefined) {
            reject(new Error('The scanner engine (OpenCV) did not initialise.'));
          } else if (Reflect.has(cv, 'Mat')) {
            // Runtime already initialised.
            resolve({ cv });
          } else {
            cv.onRuntimeInitialized = (): void => resolve({ cv });
          }
        };
        this.document.head.appendChild(script);
      },
    );
  }
}
