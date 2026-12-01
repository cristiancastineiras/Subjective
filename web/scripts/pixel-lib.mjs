// Shared pieces of the pixel sprite generators (make-pixel-*.mjs): grids of 2×2-unit cells on an N×2 canvas,
// the same tile relief everywhere and a silhouette whose convex corners are slightly rounded.

/** Tile relief: every 2×2 tile is a little darker inside, and darker still in its top-left corner. */
export const TILE_PATTERN = `<pattern id="tile-relief" width="2" height="2" patternUnits="userSpaceOnUse">
      <g transform="scale(.125)">
        <rect width="12" height="12" x="2" y="2" fill="#000" opacity=".08"/>
        <rect width="6" height="6" x="2" y="2" fill="#000" opacity=".08"/>
      </g>
    </pattern>`

/** An ASCII drawing (one string per row) → grid of labels. Every row must have the same length. */
export function parseArt(rows, name = 'sprite') {
  const grid = rows.map((row) => row.split(''))
  const width = grid[0].length
  if (grid.some((r) => r.length !== width)) throw new Error(`${name}: every row must be ${width} cells wide`)
  return grid
}

/** Horizontal runs of the cells with one of these labels, as a single path (2×2 cells). */
export function runPath(grid, labels) {
  const set = new Set(labels)
  let d = ''
  for (let y = 0; y < grid.length; y++) {
    let x = 0
    while (x < grid[y].length) {
      if (!set.has(grid[y][x])) { x++; continue }
      let w = 0
      while (x + w < grid[y].length && set.has(grid[y][x + w])) w++
      d += `M${x * 2} ${y * 2}h${w * 2}v2h-${w * 2}z`
      x += w
    }
  }
  return d
}

/** Cells where `label` is drawn and the cell one down-right is not: a one-cell drop shadow under a glyph. */
export function shadowCells(grid, from, onto, shadow) {
  const out = grid.map((row) => [...row])
  for (let y = 0; y < grid.length - 1; y++)
    for (let x = 0; x < grid[y].length - 1; x++)
      if (grid[y][x] === from && onto.includes(grid[y + 1][x + 1])) out[y + 1][x + 1] = shadow
  return out
}

/**
 * Outline of every filled cell (any label but ".") with its convex corners rounded by `r` (in cells), as one
 * path for a clipPath with clip-rule="evenodd". Cells that touch only by a corner are fine: at that vertex the
 * walk turns right, so each cell keeps its own corner.
 */
export function outlinePath(grid, r = 0.4) {
  const rows = grid.length, cols = grid[0].length
  const filled = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && grid[y][x] !== '.'
  // Edges with the filling on the right of the direction of travel (clockwise on screen).
  const edges = []
  const from = new Map()
  const add = (a, b) => {
    const key = a.join(',')
    edges.push({ a, b, used: false })
    if (!from.has(key)) from.set(key, [])
    from.get(key).push(edges.length - 1)
  }
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      if (!filled(x, y)) continue
      if (!filled(x, y - 1)) add([x, y], [x + 1, y])
      if (!filled(x + 1, y)) add([x + 1, y], [x + 1, y + 1])
      if (!filled(x, y + 1)) add([x + 1, y + 1], [x, y + 1])
      if (!filled(x - 1, y)) add([x, y + 1], [x, y])
    }

  const dir = (e) => [e.b[0] - e.a[0], e.b[1] - e.a[1]]
  const turn = (d1, d2) => d1[0] * d2[1] - d1[1] * d2[0] // > 0: right turn on screen
  const f = (n) => +(n * 2).toFixed(2) // cells → canvas units
  let outline = ''
  for (let start = 0; start < edges.length; start++) {
    if (edges[start].used) continue
    const loop = []
    let i = start
    while (!edges[i].used) {
      const e = edges[i]
      e.used = true
      loop.push(e.a)
      const options = (from.get(e.b.join(',')) ?? []).filter((j) => !edges[j].used || j === start)
      if (!options.length) break
      // Prefer the tightest right turn: at a pinch point that keeps the walk on its own cell.
      options.sort((p, q) => turn(dir(e), dir(edges[q])) - turn(dir(e), dir(edges[p])))
      i = options[0]
      if (i === start) break
    }
    // Drop the vertices that are aligned with their neighbours.
    const pts = loop.filter((v, k) => {
      const p = loop[(k + loop.length - 1) % loop.length]
      const n = loop[(k + 1) % loop.length]
      return (v[0] - p[0]) * (n[1] - v[1]) - (v[1] - p[1]) * (n[0] - v[0]) !== 0
    })
    const unit = (a, b) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy)
      return [dx / len, dy / len]
    }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    const m0 = mid(pts[0], pts[1])
    const cmds = [`M${f(m0[0])} ${f(m0[1])}`]
    for (let k = 1; k <= pts.length; k++) {
      const v = pts[k % pts.length]
      const p = pts[(k - 1) % pts.length]
      const n = pts[(k + 1) % pts.length]
      const cross = (v[0] - p[0]) * (n[1] - v[1]) - (v[1] - p[1]) * (n[0] - v[0])
      if (cross > 0) {
        // Right turn with the filling on the right: a convex corner, rounded.
        const uin = unit(p, v), uout = unit(v, n)
        cmds.push(`L${f(v[0] - uin[0] * r)} ${f(v[1] - uin[1] * r)}Q${f(v[0])} ${f(v[1])} ${f(v[0] + uout[0] * r)} ${f(v[1] + uout[1] * r)}`)
      } else cmds.push(`L${f(v[0])} ${f(v[1])}`)
    }
    outline += cmds.join('') + 'Z'
  }
  return outline
}

/**
 * A whole sprite: `layers` are painted in order, each one the cells of some labels with a fill (a colour or
 * `url(#gradient)`), and every layer gets the tile relief on top.
 */
export function spriteSvg({ grid, title, defs = '', layers, id = 'px' }) {
  const n = grid.length
  const body = layers
    .map(({ labels, fill }) => {
      const d = runPath(grid, labels)
      return d ? `<path d="${d}" fill="${fill}"/>\n    <path d="${d}" fill="url(#tile-relief)"/>` : ''
    })
    .filter(Boolean)
    .join('\n    ')
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${n * 2}" height="${n * 2}" viewBox="0 0 ${n * 2} ${n * 2}" fill="none" role="img" aria-labelledby="${id}-title">
  <title id="${id}-title">${title}</title>
  <defs>
    ${TILE_PATTERN}
    ${defs}
    <clipPath id="${id}-outline" clipPathUnits="userSpaceOnUse">
      <path clip-rule="evenodd" d="${outlinePath(grid)}"/>
    </clipPath>
  </defs>
  <g clip-path="url(#${id}-outline)">
    ${body}
  </g>
</svg>
`
}

/** `<linearGradient>` in canvas units (a 16-cell sprite is 32 units wide). */
export const linear = (id, [x1, y1, x2, y2], stops) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" gradientUnits="userSpaceOnUse">${stops
    .map(([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`)
    .join('')}</linearGradient>`
