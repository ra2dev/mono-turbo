import { Layout as ShellLayout } from '@repo/shell'
import { navigation } from './navigation'

export { ErrorBoundary, Root as default } from '@repo/shell'
export { loader } from '@repo/shell/root.server'

export function Layout({ children }: { children: React.ReactNode }) {
  return <ShellLayout navigation={navigation}>{children}</ShellLayout>
}
