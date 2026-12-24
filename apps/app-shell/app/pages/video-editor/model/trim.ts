export type Trim = { start: number; end: number }

/** The shortest clip the editor will export, in seconds. */
export const minLength = 0.1

const tenths = (seconds: number) => Math.round(seconds * 10) / 10

/** The whole clip, rounded down so the end is never past the video. */
export function fullTrim(duration: number): Trim {
  return { start: 0, end: Math.max(minLength, Math.floor(duration * 10) / 10) }
}

export function moveStart(trim: Trim, seconds: number): Trim {
  const start = Math.min(Math.max(seconds, 0), trim.end - minLength)
  return { ...trim, start: tenths(start) }
}

export function moveEnd(trim: Trim, seconds: number, duration: number): Trim {
  const end = Math.max(Math.min(seconds, duration), trim.start + minLength)
  return { ...trim, end: tenths(end) }
}

/** `0:01.5`: minutes, seconds and tenths. */
export function formatTime(seconds: number): string {
  const whole = Math.floor(seconds)
  const rest = Math.round((seconds - whole) * 10)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}.${rest}`
}

export type ExportResult = {
  fileName: string
  summary: string
  /** What a real export would be told to do, as a downloadable record. */
  json: string
}

// The export is mocked: nothing is re-encoded. A real one would hand the file
// and the trim to an encoder, which needs no server of ours.
export function mockExport(fileName: string, trim: Trim): ExportResult {
  const dot = fileName.lastIndexOf('.')
  const base = dot > 0 ? fileName.slice(0, dot) : fileName
  const extension = dot > 0 ? fileName.slice(dot) : ''
  const exportName = `${base}-trimmed${extension}`

  return {
    fileName: exportName,
    summary: `Exported ${exportName} from ${formatTime(trim.start)} to ${formatTime(trim.end)}.`,
    json: JSON.stringify({ source: fileName, ...trim }, null, 2),
  }
}
