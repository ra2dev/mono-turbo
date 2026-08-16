import { Card } from '@repo/ui'
import { NameForm } from './name-form'
import styles from './page.module.css'

export default function Home() {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <h1>Next app</h1>
        <Card title="Shared library">
          <p>
            Rendered with components from <code>@repo/ui</code>, imported
            through the library&apos;s <code>exports</code> map.
          </p>
          <NameForm />
        </Card>
      </main>
    </div>
  )
}
