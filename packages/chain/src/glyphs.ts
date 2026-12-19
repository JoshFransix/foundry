// Same table as packages/contracts/src/lib/Glyphs.sol. The stamp in the scene and the
// on-chain image have to match, so change both or neither.
export const CELL_WIDTH = 6
export const CELL_HEIGHT = 10
export const ADVANCE = 9

export const glyphs: Readonly<Record<string, string>> = {
  '0': 'M1 0h4l1 1v8l-1 1H1L0 9V1zM5 1 1 9',
  '1': 'M1 2l2-2v10M1 10h4',
  '2': 'M0 1l1-1h4l1 1v3l-6 6h6',
  '3': 'M0 0h6L3 4h2l1 1v4l-1 1H1L0 9',
  '4': 'M4 10V0L0 7h6',
  '5': 'M6 0H0v4h5l1 1v4l-1 1H0',
  '6': 'M5 0H2L0 3v6l1 1h4l1-1V6L5 5H0',
  '7': 'M0 0h6L2 10',
  '8': 'M1 0h4l1 1v3l-1 1H1L0 4V1zM1 5h4l1 1v3l-1 1H1L0 9V6z',
  '9': 'M6 5H1L0 4V1l1-1h4l1 1v6l-2 3H1',
  a: 'M1 4h4l1 1v5M6 7H1L0 8v1l1 1h5',
  b: 'M0 0v10h5l1-1V5L5 4H0',
  c: 'M6 4H1L0 5v4l1 1h5',
  d: 'M6 0v10H1L0 9V5l1-1h5',
  e: 'M0 7h6V5L5 4H1L0 5v4l1 1h5',
  f: 'M5 0H3L2 1v9M0 4h5',
  x: 'M0 4l6 6M6 4l-6 6',
  '.': 'M3 10h0',
  '#': 'M2 0 1 10M5 0 4 10M0 3h6M0 7h6',
}

export function textWidth(length: number): number {
  return length === 0 ? 0 : length * ADVANCE - (ADVANCE - CELL_WIDTH)
}

export function glyphPath(char: string): string {
  const path = glyphs[char]
  if (path === undefined) throw new RangeError(`no glyph for ${JSON.stringify(char)}`)
  return path
}
