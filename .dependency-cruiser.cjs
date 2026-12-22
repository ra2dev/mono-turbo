// Each layer lists what it may import (`pathNot`); any other workspace code is
// an error. A new top-level folder needs its own rule and must be added to
// `workspace` and to the `lint:boundaries` script.
const workspace = '^(apps|libs|modules|configs)/'

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'apps-may-only-import-self-modules-libs-configs',
      severity: 'error',
      from: { path: '^apps/([^/]+)/' },
      to: { path: workspace, pathNot: '^(apps/$1|modules|libs|configs)/' },
    },
    {
      name: 'modules-may-only-import-self-libs-configs',
      comment: 'Share between modules through libs/ or the URL.',
      severity: 'error',
      from: { path: '^modules/([^/]+)/' },
      to: { path: workspace, pathNot: '^(modules/$1|libs|configs)/' },
    },
    {
      name: 'libs-may-only-import-libs-configs',
      severity: 'error',
      from: { path: '^libs/' },
      to: { path: workspace, pathNot: '^(libs|configs)/' },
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
      name: 'module-routes-config-may-only-import-react-router-dev',
      comment:
        'routes.ts runs in Node when the app builds, so it imports no components or browser code.',
      severity: 'error',
      from: { path: '^modules/[^/]+/src/routes\\.ts$' },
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
          '^modules/[^/]+/src/routes/',
          '^apps/app-shell/app/(routes/|root\\.tsx$)',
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
      path: '(^|/)(dist|build|\\.react-router|storybook-static|e2e-report|e2e-results)/',
    },
  },
}
