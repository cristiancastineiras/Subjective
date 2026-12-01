// Draws every pixel sprite of the site in static/pixel/: the SUB mark, the accessibility figure, the GitHub star
// and the seven ways to write SUB (HTML and the six frameworks). Each one is hand-drawn on a 16×16 grid below
// (one letter per colour region, "." is empty) and gets the same treatment: tile relief, a gradient per region and
// a silhouette with slightly rounded convex corners. Deterministic: run it again and nothing changes.
//
//   node web/scripts/make-pixel-sprites.mjs
//
// The framework marks are simplified drawings of each project's logo, used only to say "works with".
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { linear, parseArt, shadowCells, spriteSvg } from './pixel-lib.mjs'

const OUT = new URL('../static/pixel/', import.meta.url)

const SPRITES = {
  // The mark: a white S on SUB blue, wrapped in SUB's own focus indicator (dark inner ring + yellow outer ring).
  sub: {
    title: 'SUB',
    art: [
      '.yyyyyyyyyyyyyy.',
      'ykkkkkkkkkkkkkky',
      'ykbbbbbbbbbbbbky',
      'ykbbbbbbbbbbbbky',
      'ykbbbbwwwwwbbbky',
      'ykbbbwwwwwwbbbky',
      'ykbbbwwbbbbbbbky',
      'ykbbbwwwwwbbbbky',
      'ykbbbbwwwwwbbbky',
      'ykbbbbbbbwwbbbky',
      'ykbbbwwwwwwbbbky',
      'ykbbbwwwwwbbbbky',
      'ykbbbbbbbbbbbbky',
      'ykbbbbbbbbbbbbky',
      'ykkkkkkkkkkkkkky',
      '.yyyyyyyyyyyyyy.',
    ],
    shadow: ['w', ['b'], 's'],
    defs: [
      linear('sub-blue', [4, 4, 28, 28], [[0, '#3d93df'], [0.55, '#1d70b8'], [1, '#14569a']]),
      linear('sub-shadow', [4, 4, 28, 28], [[0, '#0f4a86'], [1, '#003078']]),
      linear('sub-white', [0, 8, 0, 24], [[0, '#ffffff'], [1, '#dce9f6']]),
      linear('sub-yellow', [0, 0, 32, 32], [[0, '#fff27a'], [0.5, '#ffdd00'], [1, '#f2c100']]),
    ],
    layers: [
      ['y', 'url(#sub-yellow)'],
      ['k', '#0b0c0c'],
      ['b', 'url(#sub-blue)'],
      ['s', 'url(#sub-shadow)'],
      ['w', 'url(#sub-white)'],
    ],
  },

  // Universal access: a person with open arms inside a circle.
  a11y: {
    title: 'Accessibility',
    art: [
      '.....cccccc.....',
      '...cccccccccc...',
      '..cccccwwccccc..',
      '.ccccccwwcccccc.',
      '.cccccccccccccc.',
      'cccwwwwwwwwwwccc',
      'cccccccwwccccccc',
      'cccccccwwccccccc',
      'cccccccwwccccccc',
      'ccccccwwwwcccccc',
      'ccccccwccwcccccc',
      '.ccccwwccwwcccc.',
      '.ccccwccccwcccc.',
      '..cccwccccwccc..',
      '...cccccccccc...',
      '.....cccccc.....',
    ],
    defs: [
      linear('a11y-body', [4, 2, 28, 30], [[0, '#3d93df'], [0.6, '#1d70b8'], [1, '#144e81']]),
      linear('a11y-person', [0, 4, 0, 28], [[0, '#ffffff'], [1, '#e3eef8']]),
    ],
    layers: [
      ['c', 'url(#a11y-body)'],
      ['w', 'url(#a11y-person)'],
    ],
  },

  // The GitHub star of the "give it a star" band.
  star: {
    title: 'Star',
    art: [
      '................',
      '.......aa.......',
      '.......aa.......',
      '......aaaa......',
      '......aaaa......',
      '.aahaaaaaaaaaaa.',
      '.ahaaaaaaaaaaaa.',
      '..aaaaaaaaaaaa..',
      '...aaaaaaaaaa...',
      '...aaaaaaaaaa...',
      '..aaaaaaaaaaaa..',
      '..aaaaa..aaaaa..',
      '.aaaaa....aaaaa.',
      '.aaaa......aaaa.',
      '.aa..........aa.',
      '................',
    ],
    defs: [linear('star-body', [4, 4, 28, 30], [[0, '#FFE27A'], [0.55, '#FFC800'], [1, '#FF9F1C']])],
    layers: [
      ['a', 'url(#star-body)'],
      ['h', '#FFF6CF'],
    ],
  },

  // HTML5 shield with its 5: plain HTML and Web Components.
  html: {
    title: 'HTML',
    art: [
      '................',
      '.aaaaaaabbbbbbb.',
      '.aaaaaaabbbbbbb.',
      '.aaaccccddddbbb.',
      '.aaaccaabbbbbbb.',
      '.aaaccaabbbbbbb.',
      '.aaaccccdddbbbb.',
      '.aaaaaaabbddbbb.',
      '.aaaaaaabbddbbb.',
      '..aaccaabbddbb..',
      '..aaacccdddbbb..',
      '..aaaaaabbbbbb..',
      '...aaaaabbbbb...',
      '....aaaabbbb....',
      '......aabb......',
      '................',
    ],
    defs: [
      linear('html-left', [0, 0, 0, 30], [[0, '#ef5a33'], [1, '#d63d1a']]),
      linear('html-right', [0, 0, 0, 30], [[0, '#ff7a45'], [1, '#f16529']]),
    ],
    layers: [
      ['a', 'url(#html-left)'],
      ['b', 'url(#html-right)'],
      ['c', '#EBEBEB'],
      ['d', '#FFFFFF'],
    ],
  },

  react: {
    title: 'React',
    art: [
      '................',
      '....aaa..aaa....',
      '...aa.aaaa.aa...',
      '...a...aa...a...',
      '...a..aaaa..a...',
      '...aaaaaaaaaa...',
      '.aaaaaa..aaaaaa.',
      'aa..aa.cc.aa..aa',
      'aa..aa.cc.aa..aa',
      '.aaaaaa..aaaaaa.',
      '...aaaaaaaaaa...',
      '...a..aaaa..a...',
      '...a...aa...a...',
      '...aa.aaaa.aa...',
      '....aaa..aaa....',
      '................',
    ],
    defs: [linear('react-atom', [0, 0, 0, 32], [[0, '#61dafb'], [1, '#1fa6cf']])],
    layers: [
      ['a', 'url(#react-atom)'],
      ['c', 'url(#react-atom)'],
    ],
  },

  vue: {
    title: 'Vue',
    art: [
      '................',
      'aaabbbb..bbbbaaa',
      '.aaabbb..bbbaaa.',
      '.aaabbbbbbbbaaa.',
      '..aaabbbbbbaaa..',
      '..aaabbbbbbaaa..',
      '...aaabbbbaaa...',
      '...aaabbbbaaa...',
      '....aaabbaaa....',
      '....aaabbaaa....',
      '.....aaaaaa.....',
      '.....aaaaaa.....',
      '......aaaa......',
      '......aaaa......',
      '.......aa.......',
      '................',
    ],
    defs: [
      linear('vue-green', [0, 0, 0, 30], [[0, '#5fd3a0'], [1, '#33a06f']]),
      linear('vue-slate', [0, 0, 0, 20], [[0, '#41566e'], [1, '#2c3e50']]),
    ],
    layers: [
      ['a', 'url(#vue-green)'],
      ['b', 'url(#vue-slate)'],
    ],
  },

  angular: {
    title: 'Angular',
    art: [
      '................',
      '.......ab.......',
      '.....aaabbb.....',
      '...aaaaabbbbb...',
      '.aaaaaaabbbbbbb.',
      '.aaaaaawwbbbbbb.',
      '.aaaaaawwbbbbbb.',
      '.aaaaawabwbbbbb.',
      '.aaaaawabwbbbbb.',
      '.aaaawwwwwwbbbb.',
      '..aaawaabbwbbb..',
      '..aawwaabbwwbb..',
      '...aaaaabbbbb...',
      '....aaaabbbb....',
      '......aabb......',
      '.......ab.......',
    ],
    defs: [
      linear('ng-left', [0, 0, 0, 32], [[0, '#f0174a'], [1, '#c8002b']]),
      linear('ng-right', [0, 0, 0, 32], [[0, '#d0063a'], [1, '#a3001f']]),
    ],
    layers: [
      ['a', 'url(#ng-left)'],
      ['b', 'url(#ng-right)'],
      ['w', '#FFFFFF'],
    ],
  },

  svelte: {
    title: 'Svelte',
    art: [
      '........aaaa....',
      '......aaaaaaa...',
      '....aaaabbbbaa..',
      '...aaabbbbbbbaa.',
      '..aaabbbaaabbaa.',
      '..aabbbaaaaaaaa.',
      '..aabbaaaaaaaa..',
      '..aabbbbbbbaaa..',
      '..aaabbbbbbbaa..',
      '..aaaaaaaabbba..',
      '.aaaaaaaaaabba..',
      '.aabbaaaaabbaa..',
      '.aabbbbbbbbaa...',
      '..aabbbbbbaa....',
      '...aaaaaaa......',
      '....aaaa........',
    ],
    defs: [linear('svelte-body', [4, 0, 28, 32], [[0, '#ff6a33'], [1, '#e83600']])],
    layers: [
      ['a', 'url(#svelte-body)'],
      ['b', '#FFFFFF'],
    ],
  },

  solid: {
    title: 'Solid',
    art: [
      '................',
      '................',
      '.....aaaaaaaaa..',
      '...aaaaaaaaaaaa.',
      '..aaaaaaaaaaaaa.',
      '.aaaaaaaaaaaaa..',
      '.aaaaaaaaaaaa...',
      '..aaaaaaaaa.....',
      '................',
      '.....bbbbbbbbb..',
      '...bbbbbbbbbbbb.',
      '..bbbbbbbbbbbbb.',
      '.bbbbbbbbbbbbb..',
      '.bbbbbbbbbbbb...',
      '..bbbbbbbbb.....',
      '................',
    ],
    defs: [
      linear('solid-top', [2, 4, 30, 16], [[0, '#76B3E1'], [1, '#4377BB']]),
      linear('solid-bottom', [2, 18, 30, 30], [[0, '#518AC8'], [1, '#2C4F7C']]),
    ],
    layers: [
      ['a', 'url(#solid-top)'],
      ['b', 'url(#solid-bottom)'],
    ],
  },

  preact: {
    title: 'Preact',
    art: [
      '.......aa.......',
      '.....aaaaaa.....',
      '...aaaaaaaaaa...',
      '.aawwaaaaaawwaa.',
      '.aawawaaaawawaa.',
      '.aaawawaawawaaa.',
      '.aaaawawwawaaaa.',
      '.aaaaawwwwaaaaa.',
      '.aaaaawwwwaaaaa.',
      '.aaaawawwawaaaa.',
      '.aaawawaawawaaa.',
      '.aawawaaaawawaa.',
      '.aawwaaaaaawwaa.',
      '...aaaaaaaaaa...',
      '.....aaaaaa.....',
      '.......aa.......',
    ],
    defs: [linear('preact-body', [4, 0, 28, 32], [[0, '#8c5be0'], [0.55, '#673AB8'], [1, '#4e2a91']])],
    layers: [
      ['a', 'url(#preact-body)'],
      ['w', '#FFFFFF'],
    ],
  },
}

mkdirSync(fileURLToPath(OUT), { recursive: true })
for (const [name, sprite] of Object.entries(SPRITES)) {
  let grid = parseArt(sprite.art, name)
  if (grid.length !== 16 || grid[0].length !== 16) throw new Error(`${name}: the grid must be 16×16`)
  if (sprite.shadow) grid = shadowCells(grid, ...sprite.shadow)
  const svg = spriteSvg({
    grid,
    id: name,
    title: sprite.title,
    defs: sprite.defs.join('\n    '),
    layers: sprite.layers.map(([labels, fill]) => ({ labels: [...labels], fill })),
  })
  writeFileSync(new URL(`${name}.svg`, OUT), svg)
  console.log(`${name}.svg (${(svg.length / 1024).toFixed(1)} KB)`)
}
