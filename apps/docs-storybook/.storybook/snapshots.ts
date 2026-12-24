// Read by the Vitest plugin that writes the snapshots and by the Storybook panel
// that shows them.
export const snapshots = {
  // One folder for every machine: the browser always runs in the same image. A
  // string would get a suffix that differs between CI and a local run.
  snapshotRootDir: () => '__vis__',
  // Stories live outside this package, and `../` would leave the snapshot folder.
  snapshotSubpath: ({ subpath }: { subpath: string }) =>
    subpath.replace(/^(\.\.\/)+/, ''),
}
