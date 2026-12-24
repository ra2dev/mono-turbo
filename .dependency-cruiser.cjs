// Inspired by feature-sliced design. Layers from lowest to highest: code may import from
// its own slice and from the layers below it. `app` is on top: the files that
// sit directly in `apps/x/app` (app-shell) or in `apps/x/src/app` (app-vite).
// See docs/architecture.md.
const workspace = '^(apps|libs|configs)/'
const root = '^apps/[^/]+/(?:app|src)'

// `at` matches the layer. `slice` matches one slice in it, up to the folder that
// holds its segments. A lib belongs to the layer that its name starts with.
const layers = [
  { name: 'shared', at: `(?:${root}/shared|^libs/ui)/` },
  {
    name: 'entities',
    lib: 'entity',
    at: `(?:${root}/entities|^libs/entity-[^/]+)/`,
    slice: `(?:${root}/entities/[^/]+|^libs/entity-[^/]+/src)/`,
  },
  {
    name: 'features',
    lib: 'feature',
    at: `(?:${root}/features|^libs/feature-[^/]+)/`,
    slice: `(?:${root}/features/[^/]+|^libs/feature-[^/]+/src)/`,
  },
  {
    name: 'pages',
    at: `${root}/pages/`,
    slice: `${root}/pages/[^/]+/`,
    // React Router's config for the page, instead of an index.
    entry: 'routes\\.ts',
  },
]
const sliced = layers.filter(({ slice }) => slice)

const publicFiles = ({ slice, entry }) =>
  `${slice}(?:index(?:\\.server)?\\.ts${entry ? `|${entry}` : ''})$`

// Files outside a segment (`ui`, `model`, `api`, `lib`, `config`), other than a
// slice's public files and `__tests__`.
const misplaced = {
  path: sliced.map(({ at }) => at),
  pathNot: [
    ...sliced.map(
      ({ slice }) => `${slice}(?:ui|model|api|lib|config|__tests__)/`
    ),
    ...sliced.map(publicFiles),
    '^libs/[^/]+/test/',
  ],
}

// Folders that are not a layer, in an app or in libs.
const unknownLayer = {
  path: [
    '^apps/[^/]+/app/(?!(?:pages|features|entities|shared|__tests__)/)[^/]+/',
    '^apps/[^/]+/src/(?!(?:app|pages|features|entities|shared)/)',
    '^libs/(?!ui/|feature-|entity-)',
  ],
}

// A file is reported whether it imports, is imported, or neither.
const forbidFiles = (name, comment, files) => [
  { name, comment, severity: 'error', from: files, to: {} },
  { name, comment, severity: 'error', from: {}, to: files },
  {
    name,
    comment,
    severity: 'error',
    from: { ...files, orphan: true },
    to: {},
  },
]

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    ...layers.map(({ name, at }, index) => ({
      name: `${name}-may-only-import-lower-layers`,
      severity: 'error',
      from: { path: at },
      to: {
        path: workspace,
        pathNot: [
          ...layers.slice(0, index + 1).map((layer) => layer.at),
          '^configs/',
        ],
      },
    })),
    ...sliced.map(({ name, at, lib }) => ({
      name: `${name}-may-not-import-each-other`,
      comment:
        'Compose slices in a higher layer, or move the shared part down.',
      severity: 'error',
      from: {
        path: `^(apps/[^/]+/(?:app|src)/${name}/[^/]+${lib ? `|libs/${lib}-[^/]+` : ''})/`,
      },
      to: { path: at, pathNot: '^$1/' },
    })),
    ...sliced.map((layer) => ({
      name: `${layer.name}-only-through-their-public-files`,
      comment: 'Import index.ts, or index.server.ts for server code.',
      severity: 'error',
      from: { pathNot: layer.at },
      to: { path: layer.at, pathNot: publicFiles(layer) },
    })),
    {
      name: 'ui-only-through-its-public-files',
      severity: 'error',
      from: { pathNot: '^libs/ui/' },
      to: {
        path: '^libs/ui/',
        pathNot: '^libs/ui/src/(index\\.ts|styles\\.css)$',
      },
    },
    ...forbidFiles(
      'slice-files-belong-in-a-segment',
      'Put the file in ui/, model/, api/, lib/ or config/.',
      misplaced
    ),
    ...forbidFiles(
      'folders-must-be-a-known-layer',
      'Apps: pages, features, entities, shared. Libs: ui, feature-*, entity-*.',
      unknownLayer
    ),
    ...forbidFiles(
      'specs-belong-in-tests-folder',
      'Put the spec in a __tests__ folder next to the code it tests.',
      { path: '\\.spec\\.tsx?$', pathNot: '/__tests__/[^/]+$' }
    ),
    ...forbidFiles(
      'stories-belong-next-to-their-component',
      'Storybook collects stories only from src/ or app/ of an app or a lib.',
      {
        path: '\\.stories\\.[jt]sx?$',
        pathNot: '^(apps/[^/]+/(app|src)|libs/[^/]+/src)/.+\\.stories\\.tsx$',
      }
    ),
    {
      name: 'stories-may-not-import-routes',
      comment:
        'A route can import server code, which Storybook would load in the browser. Move the component to its own file.',
      severity: 'error',
      from: { path: '\\.stories\\.tsx$' },
      to: { path: '\\.route\\.tsx?$' },
    },
    {
      name: 'apps-may-not-import-each-other',
      comment: 'Share between apps through libs/.',
      severity: 'error',
      from: { path: '^apps/([^/]+)/' },
      to: { path: '^apps/', pathNot: '^apps/$1/' },
    },
    {
      name: 'libs-may-not-import-apps',
      severity: 'error',
      from: { path: '^libs/' },
      to: { path: '^apps/' },
    },
    {
      name: 'libs-may-not-use-a-router-or-server-code',
      comment:
        'Every app must be able to use a lib. Take data and callbacks as props.',
      severity: 'error',
      from: { path: '^libs/' },
      to: {
        path: [
          'node_modules/(@react-router/|react-router/)',
          '\\.server\\.tsx?$',
        ],
      },
    },
    {
      name: 'ui-may-only-import-self-configs',
      comment: '@repo/ui is published, so it cannot use private packages.',
      severity: 'error',
      from: { path: '^libs/ui/' },
      to: { path: workspace, pathNot: '^(libs/ui|configs)/' },
    },
    {
      name: 'configs-may-only-import-configs',
      severity: 'error',
      from: { path: '^configs/' },
      to: { path: workspace, pathNot: '^configs/' },
    },
    {
      name: 'page-routes-config-may-only-import-react-router-dev',
      comment:
        'routes.ts runs in Node when the app builds, so it imports no components or browser code.',
      severity: 'error',
      from: { path: `${root}/pages/[^/]+/routes\\.ts$` },
      to: { pathNot: 'node_modules/@react-router/dev/' },
    },
    {
      name: 'server-files-only-from-routes-and-server-files',
      comment: 'Only loaders, actions and other server code use *.server.ts.',
      severity: 'error',
      from: {
        pathNot: [
          '\\.server\\.tsx?$',
          '\\.spec\\.tsx?$',
          '\\.route\\.tsx?$',
          '^apps/app-shell/app/root\\.tsx$',
          '^apps/app-shell/scripts/',
        ],
      },
      to: { path: '\\.server\\.tsx?$' },
    },
    {
      name: 'no-unresolvable',
      comment: 'An import that does not resolve would escape the rules above.',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    // Type-only imports cross boundaries too.
    tsPreCompilationDeps: true,
    // Any workspace tsconfig inherits the shared `paths`; base.json itself has no
    // source files, which the TypeScript compiler rejects.
    tsConfig: { fileName: 'libs/ui/tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'types', 'default'],
    },
    doNotFollow: { path: 'node_modules' },
    exclude: {
      // Only our own build output: npm packages are resolved into their `dist`.
      path: '^(apps|libs|configs)/[^/]+/(dist|build|\\.react-router|storybook-static|e2e-report|e2e-results)/',
    },
  },
}
