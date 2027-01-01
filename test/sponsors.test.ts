import { expect, it } from 'vitest'
import { buildApiInfo, renderApiInfoHtml } from '../src/api-info.ts'
import { analyzePlacement, boundary } from '../src/sponsor-schedule.ts'
import { sponsorSection } from '../src/sponsors.ts'

it('includes the entire Shanghai end date but stops at an explicit end time', () => {
  expect(boundary('2026-12-30')).toBe(Date.parse('2026-12-29T16:00:00Z'))
  expect(boundary('2026-12-30', true)).toBe(boundary('2026-12-31'))
  expect(boundary('2026-12-30T12:00', true)).toBe(boundary('2026-12-30T04:00:00Z'))
  expect(boundary('2026-02-29')).toBeNaN()
  expect(boundary(null)).toBeNaN()
})

it('embeds a standalone schedule parser in the upstream sponsor section', () => {
  const source = sponsorSection.split('const boundary = ')[1].split('function shuffle')[0]
  const parse = new Function('return ' + source)()
  expect(parse('2026-12-30', true)).toBe(boundary('2026-12-31'))
})

it('weights by overlap duration, merging duplicate ids and respecting adjacent bookings', () => {
  const { totals, conflicts } = analyzePlacement(
    [
      { id: 'a', start: 0, end: 10 },
      { id: 'a', start: 5, end: 10 },
      { id: 'b', start: 5, end: 10 },
      { id: 'c', start: 10, end: 11 },
    ],
    'banner',
  )
  expect(totals.get('a')).toEqual({ duration: 10, shareMs: 7.5, peak: 2 })
  expect(totals.get('c')?.peak).toBe(1)
  expect(conflicts).toEqual([])
})

it('reports only the overloaded interval and keeps all participants', () => {
  const { totals, conflicts } = analyzePlacement(
    ['a', 'b', 'c', 'd'].map((id, start) => ({ id, start, end: 5 })),
    'banner',
  )
  expect(conflicts).toEqual([{ start: 3, end: 5, ids: ['a', 'b', 'c', 'd'] }])
  expect(totals.get('d')?.shareMs).toBe(0.5)
})

it('rejects overlapping pinned sponsors but permits same-instant handover', () => {
  const bookings = [
    { id: 'a', start: 0, end: 10 },
    { id: 'b', start: 10, end: 20 },
  ]
  expect(analyzePlacement(bookings, 'pinned').conflicts).toEqual([])
  bookings[1].start = 9
  expect(analyzePlacement(bookings, 'pinned').conflicts).toEqual([{ start: 9, end: 10, ids: ['a', 'b'] }])
})

it('preserves the self-hosted fork homepage without upstream sponsor UI or fetch script', () => {
  const html = renderApiInfoHtml(buildApiInfo(), 'https://self-hosted.example')
  expect(html).toContain('/skill.md')
  expect(html).toContain('quick-start-prompt')
  expect(html).not.toContain('sponsor.viki.moe')
  expect(html).not.toContain('loadSponsors')
  expect(html).not.toContain('sponsor-pinned')
  expect(html).not.toContain('sponsor-banner')
  expect(html).not.toContain('sponsor-list')
  expect(html).not.toContain('支持 60s 运营')
})
