import { createConfig } from '@nx/angular-rspack';

export default createConfig(
  {
    options: {
      root: __dirname,

      outputPath: {
        base: '../../dist/apps/web',
      },
      index: './src/index.html',
      browser: './src/main.ts',
      tsConfig: './tsconfig.app.json',
      inlineStyleLanguage: 'scss',
      // Lets Sass resolve package imports such as `@use '@angular/material'`.
      stylePreprocessorOptions: {
        includePaths: ['../../node_modules'],
      },
      assets: [
        {
          glob: '**/*',
          input: './public',
        },
        // OpenCV.js (~9 MB) is served as a static file and loaded on demand by
        // the document scanner, so it never lands in the JS bundle and works offline.
        {
          glob: 'opencv.js',
          input: '../../node_modules/jscanify/src',
          output: 'vendor/opencv',
        },
      ],
      styles: [
        '../../node_modules/@fontsource/roboto/400.css',
        '../../node_modules/@fontsource/roboto/500.css',
        '../../node_modules/material-symbols/outlined.css',
        './src/styles.scss',
      ],
      devServer: {},
    },
  },
  {
    production: {
      options: {
        budgets: [
          {
            type: 'initial',
            maximumWarning: '500kb',
            maximumError: '1mb',
          },
          {
            type: 'anyComponentStyle',
            maximumWarning: '4kb',
            maximumError: '8kb',
          },
        ],
        outputHashing: 'all',
        // Generates ngsw.json + ngsw-worker.js from ngsw-config.json (offline support, installable PWA).
        serviceWorker: true,
        devServer: {},
      },
    },

    development: {
      options: {
        optimization: false,
        vendorChunk: true,
        extractLicenses: false,
        sourceMap: true,
        namedChunks: true,
        devServer: {},
      },
    },
  },
);
