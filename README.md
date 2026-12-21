# PhotoScanner

A CamScanner-style document scanner: open a photo, the document edges are detected
([jscanify](https://github.com/puffinsoft/jscanify) + OpenCV.js), adjust the corners,
crop/flatten, pick a filter (original, grayscale, black & white), rotate and save.
Built with Angular + Angular Material in an Nx workspace (`apps/web`).

## Structure

```
apps/web/src/app/
├── core/file-system/         # the only code that touches device files
│   ├── file-system.service.ts          # abstract FileSystemService (the DI token)
│   ├── browser-file-system.service.ts  # browser adapter: file input, save picker / download
│   └── provide-file-system.ts          # picks the adapter for the current host
├── features/document-scanner/ # all jscanify/OpenCV code is isolated here
│   ├── document-scanner.component.*    # public widget: [source] Blob in, (completed) out
│   ├── components/corner-editor/       # draggable 4-corner frame over the photo
│   ├── components/scan-preview/        # shows the rendered page
│   ├── services/scan-engine.service.ts # detect / extract / filter; owns jscanify + OpenCV memory
│   ├── services/opencv-loader.service.ts # loads OpenCV.js once, on first use
│   └── index.ts                        # exports DocumentScannerComponent + ScannedDocument only
└── pages/scan/               # wires FileSystemService to the scanner widget
```

OpenCV.js (~9 MB) is copied from `jscanify/src/opencv.js` to `vendor/opencv/` at build time and
loaded on demand; fonts and icons are self-hosted, so the app works offline inside a wrapper.

### Installable PWA

Production builds include Angular's service worker (`apps/web/ngsw-config.json`) and a web app
manifest (`apps/web/public/manifest.webmanifest`). The app shell, OpenCV.js and the fonts are
pre-cached, so the installed app works offline from its first launch.

- `core/pwa/`: `providePwa()` registers the service worker; `AppInstallService` turns the browser's
  `beforeinstallprompt` (Chromium desktop and Android) into an install option, or gives manual steps
  where no prompt exists (iOS/iPadOS Safari, macOS Safari, Firefox Android); `AppUpdateService`
  offers a reload when a new version has been downloaded.
- `features/install-app/`: the toolbar's "Install app" button.

The service worker is off in `nx serve`. To try installing, run `npx nx build web` and
`npx nx serve-static web`. Browsers only allow installing over HTTPS (or `localhost`).

### Adding a desktop/mobile wrapper (Tauri preferred)

Write a `TauriFileSystemService extends FileSystemService` (e.g. with `@tauri-apps/plugin-dialog`
and `@tauri-apps/plugin-fs`) next to the browser adapter and select it in `provideFileSystem()`.
Nothing else in the app needs to change. Inside a wrapper the service worker isn't needed (files are
local); disable it in `providePwa()` there.

## Run tasks

To run the dev server for your app, use:

```sh
npx nx serve web
```

To create a production bundle:

```sh
npx nx build web
```

To see all available targets to run for a project, run:

```sh
npx nx show project web
```

These targets are either [inferred automatically](https://nx.dev/concepts/inferred-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) or defined in the `project.json` or `package.json` files.

[More about running tasks in the docs &raquo;](https://nx.dev/features/run-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Add new projects

While you could add new projects to your workspace manually, you might want to leverage [Nx plugins](https://nx.dev/concepts/nx-plugins?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) and their [code generation](https://nx.dev/features/generate-code?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) feature.

Use the plugin's generator to create new projects.

To generate a new application, use:

```sh
npx nx g @nx/angular:app demo
```

To generate a new library, use:

```sh
npx nx g @nx/angular:lib mylib
```

You can use `npx nx list` to get a list of installed plugins. Then, run `npx nx list <plugin-name>` to learn about more specific capabilities of a particular plugin. Alternatively, [install Nx Console](https://nx.dev/getting-started/editor-setup?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) to browse plugins and generators in your IDE.

[Learn more about Nx plugins &raquo;](https://nx.dev/concepts/nx-plugins?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) | [Browse the plugin registry &raquo;](https://nx.dev/plugin-registry?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Set up CI!

### Step 1

To connect to Nx Cloud, run the following command:

```sh
npx nx connect
```

Connecting to Nx Cloud ensures a [fast and scalable CI](https://nx.dev/ci/intro/why-nx-cloud?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) pipeline. It includes features such as:

- [Remote caching](https://nx.dev/ci/features/remote-cache?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Task distribution across multiple machines](https://nx.dev/ci/features/distribute-task-execution?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Automated e2e test splitting](https://nx.dev/ci/features/split-e2e-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Task flakiness detection and rerunning](https://nx.dev/ci/features/flaky-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

### Step 2

Use the following command to configure a CI workflow for your workspace:

```sh
npx nx g ci-workflow
```

[Learn more about Nx on CI](https://nx.dev/ci/intro/ci-with-nx#ready-get-started-with-your-provider?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Install Nx Console

Nx Console is an editor extension that enriches your developer experience. It lets you run tasks, generate code, and improves code autocompletion in your IDE. It is available for VSCode and IntelliJ.

[Install Nx Console &raquo;](https://nx.dev/getting-started/editor-setup?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Useful links

Learn more:

- [Learn more about this workspace setup](https://nx.dev/getting-started/tutorials/angular-monorepo-tutorial?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Learn about Nx on CI](https://nx.dev/ci/intro/ci-with-nx?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Releasing Packages with Nx release](https://nx.dev/features/manage-releases?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [What are Nx plugins?](https://nx.dev/concepts/nx-plugins?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

And join the Nx community:

- [Discord](https://go.nx.dev/community)
- [Follow us on X](https://twitter.com/nxdevtools) or [LinkedIn](https://www.linkedin.com/company/nrwl)
- [Our Youtube channel](https://www.youtube.com/@nxdevtools)
- [Our blog](https://nx.dev/blog?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
