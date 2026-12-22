import { Button } from '@repo/ui'
import { type ChangeEvent, useEffect, useRef, useState } from 'react'
import {
  type ExportResult,
  formatTime,
  fullTrim,
  mockExport,
  moveEnd,
  moveStart,
  type Trim,
} from './trim'
import styles from './video-editor.module.css'

// Browser-only: it needs `File`, object URLs and a `<video>` element. The
// route loads it after hydration, so this file ships in its own chunk.
export default function Editor() {
  const video = useRef<HTMLVideoElement>(null)
  const previewing = useRef(false)
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [duration, setDuration] = useState<number | null>(null)
  const [trim, setTrim] = useState<Trim>({ start: 0, end: 0 })
  const [exported, setExported] = useState<ExportResult | null>(null)

  useEffect(() => {
    if (!file) return
    const objectUrl = URL.createObjectURL(file)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])

  function pick(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null)
    setDuration(null)
    setExported(null)
  }

  function loaded(seconds: number) {
    if (!Number.isFinite(seconds)) return
    setDuration(seconds)
    setTrim(fullTrim(seconds))
  }

  function preview() {
    if (!video.current) return
    previewing.current = true
    video.current.currentTime = trim.start
    void video.current.play()
  }

  function stopAtEnd() {
    const element = video.current
    if (previewing.current && element && element.currentTime >= trim.end) {
      element.pause()
      previewing.current = false
    }
  }

  return (
    <div className={styles.editor}>
      <label>
        Video file
        <br />
        <input accept="video/*" onChange={pick} type="file" />
      </label>
      {url ? (
        // biome-ignore lint/a11y/useMediaCaption: a file picked from the visitor's disk has no captions to offer
        <video
          className={styles.preview}
          controls
          onLoadedMetadata={(event) => loaded(event.currentTarget.duration)}
          onTimeUpdate={stopAtEnd}
          ref={video}
          src={url}
        />
      ) : null}
      {file && duration !== null ? (
        <div className={styles.trim}>
          <label className={styles.slider}>
            Start: {formatTime(trim.start)}
            <input
              max={duration}
              min={0}
              onChange={(event) =>
                setTrim(moveStart(trim, event.target.valueAsNumber))
              }
              step={0.1}
              type="range"
              value={trim.start}
            />
          </label>
          <label className={styles.slider}>
            End: {formatTime(trim.end)}
            <input
              max={duration}
              min={0}
              onChange={(event) =>
                setTrim(moveEnd(trim, event.target.valueAsNumber, duration))
              }
              step={0.1}
              type="range"
              value={trim.end}
            />
          </label>
          <div className={styles.actions}>
            <Button onClick={preview} variant="secondary">
              Preview trim
            </Button>
            <Button onClick={() => setExported(mockExport(file.name, trim))}>
              Export (mock)
            </Button>
          </div>
        </div>
      ) : null}
      {exported ? (
        <div className={styles.result} role="status">
          <p>{exported.summary}</p>
          <p>Mocked: nothing was re-encoded.</p>
          <a
            download={`${exported.fileName}.json`}
            href={`data:application/json,${encodeURIComponent(exported.json)}`}
          >
            Download the trim as JSON
          </a>
        </div>
      ) : null}
    </div>
  )
}
