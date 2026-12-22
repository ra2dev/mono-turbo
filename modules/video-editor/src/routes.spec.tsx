import { render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import VideoEditor from './routes/editor'

describe('video editor route', () => {
  test('the server renders a placeholder, not the editor', () => {
    const html = renderToString(<VideoEditor />)

    expect(html).toContain('Loading the editor')
    expect(html).toContain('needs JavaScript')
    expect(html).not.toContain('Video file')
  })

  test('the browser loads the editor after the first render', async () => {
    render(<VideoEditor />)

    expect(await screen.findByLabelText('Video file')).toBeVisible()
    expect(screen.queryByText('Loading the editor…')).toBeNull()
  })
})
