import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import Editor from './Editor'

// jsdom has no object URLs and does not decode media.
beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:clip')
  URL.revokeObjectURL = vi.fn()
})

afterEach(() => {
  Reflect.deleteProperty(URL, 'createObjectURL')
  Reflect.deleteProperty(URL, 'revokeObjectURL')
})

async function openClip(duration = 3) {
  const { container } = render(<Editor />)
  await userEvent.upload(
    screen.getByLabelText('Video file'),
    new File(['x'], 'clip.webm', { type: 'video/webm' })
  )
  const video = container.querySelector('video')
  if (!video) throw new Error('no video element')
  Object.defineProperty(video, 'duration', { value: duration })
  fireEvent.loadedMetadata(video)
  return video
}

describe('Editor', () => {
  test('asks for a file before showing anything else', () => {
    render(<Editor />)

    expect(screen.getByLabelText('Video file')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Export (mock)' })).toBeNull()
  })

  test('previews the chosen file', async () => {
    const video = await openClip()

    expect(video).toHaveAttribute('src', 'blob:clip')
  })

  test('starts with the whole clip selected', async () => {
    await openClip()

    expect(screen.getByLabelText(/^Start/)).toHaveValue('0')
    expect(screen.getByLabelText(/^End/)).toHaveValue('3')
  })

  test('trims with the sliders', async () => {
    await openClip()

    fireEvent.change(screen.getByLabelText(/^End/), {
      target: { value: '1.5' },
    })

    expect(screen.getByText('End: 0:01.5')).toBeVisible()
  })

  test('does not let the start pass the end', async () => {
    await openClip()
    fireEvent.change(screen.getByLabelText(/^End/), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText(/^Start/), {
      target: { value: '2' },
    })

    expect(screen.getByText('Start: 0:00.9')).toBeVisible()
  })

  test('exports the trim as a mock and says so', async () => {
    await openClip()
    fireEvent.change(screen.getByLabelText(/^End/), {
      target: { value: '1.5' },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Export (mock)' }))

    expect(screen.getByRole('status')).toHaveTextContent(
      'Exported clip-trimmed.webm from 0:00.0 to 0:01.5.'
    )
    expect(screen.getByText('Mocked: nothing was re-encoded.')).toBeVisible()
  })

  test('forgets the export when another file is chosen', async () => {
    await openClip()
    await userEvent.click(screen.getByRole('button', { name: 'Export (mock)' }))
    await userEvent.upload(
      screen.getByLabelText('Video file'),
      new File(['y'], 'other.webm', { type: 'video/webm' })
    )

    expect(screen.queryByRole('status')).toBeNull()
  })

  test('ignores metadata that has no duration', async () => {
    await openClip(Number.NaN)

    expect(screen.queryByRole('button', { name: 'Export (mock)' })).toBeNull()
  })
})
