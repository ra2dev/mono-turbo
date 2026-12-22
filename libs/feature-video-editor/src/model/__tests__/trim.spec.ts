import { describe, expect, test } from 'vitest'
import {
  formatTime,
  fullTrim,
  minLength,
  mockExport,
  moveEnd,
  moveStart,
} from '../trim'

describe('trim', () => {
  test('starts as the whole clip, rounded down to a tenth', () => {
    expect(fullTrim(3)).toEqual({ start: 0, end: 3 })
    expect(fullTrim(2.96)).toEqual({ start: 0, end: 2.9 })
  })

  test('keeps a minimum length for a clip shorter than it', () => {
    expect(fullTrim(0.01).end).toBe(minLength)
  })

  test('moves the start', () => {
    expect(moveStart({ start: 0, end: 3 }, 1.26)).toEqual({
      start: 1.3,
      end: 3,
    })
  })

  test('keeps the start inside the clip and before the end', () => {
    expect(moveStart({ start: 0, end: 3 }, -5).start).toBe(0)
    expect(moveStart({ start: 0, end: 3 }, 9).start).toBe(2.9)
  })

  test('moves the end', () => {
    expect(moveEnd({ start: 0, end: 3 }, 1.5, 3)).toEqual({
      start: 0,
      end: 1.5,
    })
  })

  test('keeps the end inside the clip and after the start', () => {
    expect(moveEnd({ start: 1, end: 3 }, 9, 3).end).toBe(3)
    expect(moveEnd({ start: 1, end: 3 }, 0, 3).end).toBe(1.1)
  })
})

describe('formatTime', () => {
  test.each([
    [0, '0:00.0'],
    [1.5, '0:01.5'],
    [65.2, '1:05.2'],
  ])('formats %s seconds as %s', (seconds, text) => {
    expect(formatTime(seconds)).toBe(text)
  })
})

describe('mockExport', () => {
  test('names the result after the source and describes the trim', () => {
    const result = mockExport('holiday.webm', { start: 0.5, end: 2 })

    expect(result.fileName).toBe('holiday-trimmed.webm')
    expect(result.summary).toBe(
      'Exported holiday-trimmed.webm from 0:00.5 to 0:02.0.'
    )
    expect(JSON.parse(result.json)).toEqual({
      source: 'holiday.webm',
      start: 0.5,
      end: 2,
    })
  })

  test('handles a file name without an extension', () => {
    expect(mockExport('clip', { start: 0, end: 1 }).fileName).toBe(
      'clip-trimmed'
    )
  })
})
