// All illustration lives here. Anchors are centered at the foot of each prop.
// This is the single asset layer: replace a painter with drawImage() of real
// art to reskin without touching the simulation or the renderer.
import { t, type Station, regions, X, Y, HEIGHT, jobs, type JobType } from './data'
import { TOWN, SQUARE } from './town'
import { GUARD, PATHS, FIELD_X } from './guard'
const ink = '#633e34',
  white = '#fff9e5',
  green = '#266751',
  dark = '#244e45',
  wood = '#c87c45',
  honey = '#f3bb6b',
  red = '#e9603b',
  gold = '#ffbe32'
type C = CanvasRenderingContext2D
let c: C
export function canvas(w: number, h: number, fn: () => void, res = 1) {
  const prev = c,
    a = document.createElement('canvas')
  a.width = Math.ceil(w * res)
  a.height = Math.ceil(h * res)
  c = a.getContext('2d')!
  c.scale(res, res)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  fn()
  c = prev
  return a
}
function paint(f: string, s = '', w = 2) {
  if (f) {
    c.fillStyle = f
    c.fill()
  }
  if (s) {
    c.strokeStyle = s
    c.lineWidth = w
    c.stroke()
  }
}
function e(x: number, y: number, rx: number, ry: number, f: string, s = '', w = 2, a = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2)
  paint(f, s, w)
}
function b(x: number, y: number, w: number, h: number, r: number | number[], f: string, s = '', l = 2) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  paint(f, s, l)
}
function line(s: string, w: number, ...a: number[]) {
  c.beginPath()
  c.moveTo(a[0], a[1])
  for (let j = 2; j < a.length; j += 2) c.lineTo(a[j], a[j + 1])
  paint('', s, w)
}
function poly(f: string, s: string, w: number, ...a: number[]) {
  c.beginPath()
  c.moveTo(a[0], a[1])
  for (let j = 2; j < a.length; j += 2) c.lineTo(a[j], a[j + 1])
  c.closePath()
  paint(f, s, w)
}
function at(x: number, y: number, k: number, fn: () => void, r = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(r)
  c.scale(k, k)
  fn()
  c.restore()
}
function label(v: string, x: number, y: number, size = 17, col = ink, weight = 800) {
  c.fillStyle = col
  c.font = weight + ' ' + size + 'px "PingFang SC", "Noto Sans CJK SC", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(v, x, y)
}
function petal(x: number, y: number, r: number, col = white, n = 7) {
  for (let j = 0; j < n; j++) {
    const a = (j * 2 * Math.PI) / n
    e(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.5, r * 0.31, col, '', 0, a)
  }
  e(x, y, r * 0.43, r * 0.43, '#e89928')
  e(x - 0.4, y - 1, r * 0.36, r * 0.34, '#ffcf3e')
}
function leaf(x: number, y: number, a: number, k = 1, col = '#41864b') {
  e(x, y, 9 * k, 4.4 * k, col, '', 0, a)
}
function daisy(x: number, y: number, r: number, col = white) {
  line('#367b48', 2, x, y, x + 2, y + r * 1.9)
  leaf(x + 6, y + r, 0.65 * -1, r / 11)
  leaf(x - 3, y + r * 1.42, 0.55, r / 12, '#71a63c')
  petal(x, y, r, col)
}
export function iconFile(n: number) {
  return canvas(n, n, () => {
    c.scale(n / 180, n / 180)
    b(0, 0, 180, 180, 0, '#1c7866')
    e(90, 92, 75, 74, '#38977e')
    leaf(65, 121, 0.58, 3.4, '#acdb69')
    leaf(117, 115, -0.55, 3.5, '#92ce5b')
    petal(90, 72, 49)
    poly('#d47439', ink, 4, 19, 115, 101, 123, 161, 115, 136, 146, 44, 146)
    line(honey, 8, 24, 116, 90, 122, 156, 116)
    line('#9bf0ce', 5, 25, 154, 75, 154)
    line('#9bf0ce', 5, 92, 154, 143, 154)
  })
}
function coin(x = 0, y = 0, n = 1) {
  at(x, y, n, () => {
    e(0, 2, 13, 13, '#ce7025', '#935126', 1.8)
    e(0, 0, 13, 13, gold, '#9c5421', 1.7)
    e(0, 0, 9.7, 9.7, '#ffcc42', '#ffe795', 2)
    b(-3.5, -3.5, 7, 7, 1, '#dc8224', '#ba6720', 1.2)
    line('#fff8bd', 2, -9, -5, -6, -8)
  })
}
function basket(x = 0, y = 0, z = 1) {
  at(x, y, z, () => {
    e(0, 0, 11, 12, '', ink, 4.8)
    e(0, 0, 11, 12, '', honey, 2)
    poly('#da9141', ink, 2, -15, -2, 15, -2, 11, 12, -11, 12)
    for (let j = -1; j <= 1; j++) line('#ac612b', 1.5, j * 7, 1, j * 6, 10)
    line('#f4ba62', 2, -11, 5, 11, 5)
    b(-16, -4, 32, 5, 2, honey, ink, 1.5)
  })
}
function duck(x: number, y: number, z = 1) {
  at(x, y, z, () => {
    e(0, 3, 16, 10, '#fff3d4', '#af804b', 1.7)
    e(8, -6, 9, 10, '#fffdf0', '#af804b', 1.6)
    e(16, -3, 6, 2.8, '#ed9328')
    e(10, -8, 1.9, 2.3, ink)
    e(8, -4, 2, 1.2, '#fcac76')
    e(-5, 3, 9, 5, '#ffdda0')
  })
}
// Estate animals (1.12.0): side views facing right; the renderer flips them to face the other way.
function cow(x: number, y: number, z = 1) {
  at(x, y, z, () => {
    e(0, 10, 24, 6, '#39694033')
    for (const a of [-12, -5, 5, 12]) b(a - 3, 4, 6, 12, 2, '#f5efe6', ink, 1.4)
    e(0, -4, 24, 14, '#fbf6ee', ink, 1.8)
    e(-8, -6, 8, 6, '#3d3a3a')
    e(7, 0, 6, 5, '#3d3a3a')
    e(-3, 7, 9, 5, '#f4b9c5')
    line(ink, 2, -22, -6, -28, 4)
    e(19, -12, 10, 9, '#fbf6ee', ink, 1.8)
    e(23, -8, 6, 4, '#f4b9c5')
    e(21, -15, 1.8, 2, ink)
    e(14, -20, 4, 3, '#fbf6ee', ink, 1.2)
    e(24, -21, 4, 3, '#fbf6ee', ink, 1.2)
    line('#d9c9a0', 2.5, 13, -22, 11, -27)
    line('#d9c9a0', 2.5, 25, -23, 27, -28)
  })
}
function sheep(x: number, y: number, z = 1) {
  at(x, y, z, () => {
    e(0, 9, 20, 5, '#39694033')
    for (const a of [-9, -3, 4, 10]) b(a - 2, 3, 5, 10, 2, '#3f3a3a', ink, 1)
    e(0, -4, 21, 13, '#fffaf0', ink, 1.8)
    for (const [a, d] of [
      [-10, -12],
      [0, -14],
      [10, -12],
      [-13, -4],
      [13, -5],
    ])
      e(a, d, 7, 6, '#fffaf0', ink, 1.4)
    e(15, -8, 8, 7, '#4a403f', ink, 1.6)
    e(17, -10, 1.6, 1.8, white)
    e(10, -14, 4, 2.5, '#4a403f', ink, 1)
  })
}
// The barn, apple trees and a pond rim for the estate's terrain.
function barn(x: number, y: number, k = 1) {
  at(x, y, k, () => {
    e(0, 2, 96, 16, '#56763844')
    b(-70, -70, 140, 72, 3, '#c9533a', '#8a3a2a', 3)
    for (const a of [-50, -20, 10, 40]) line('#a33f2d', 2, a, -68, a, 0)
    poly('#8a3a2a', '#5a2a1a', 3, -78, -70, 0, -118, 78, -70)
    poly('#b85a3a', '', 0, -66, -72, 0, -108, 66, -72)
    b(-20, -50, 40, 52, [12, 12, 0, 0], '#6b3f2a', ink, 2.5)
    line('#d7a46a', 2.5, -18, -48, 18, -2)
    line('#d7a46a', 2.5, -18, -2, 18, -48)
    b(-6, -92, 12, 10, 2, '#fff1c0', ink, 2)
    b(-62, -58, 18, 18, 3, '#fff1c0', ink, 2)
    b(44, -58, 18, 18, 3, '#fff1c0', ink, 2)
  })
}
function appleTree(x: number, y: number, z = 1) {
  tree(x, y, z, ['#3b7d47', '#5ea64c', '#86c457', '#aedb6a'])
  at(x, y, z, () => {
    for (const [a, d] of [
      [-18, -48],
      [8, -60],
      [22, -40],
      [-4, -36],
      [14, -24],
    ])
      e(a, d, 5, 5, '#e8463a', '#9c2a22', 1.2)
  })
}
// Discoveries and travel (1.13.0).
function wildflower(sub: number) {
  // 铃兰 lily of the valley, 蓝铃花 bluebells, 野百合 wild lily, 四叶草 four-leaf clover.
  line('#4f9a4a', 2.5, 0, 14, 0, -6)
  leaf(-6, 8, -0.6, 0.9, '#5fae5a')
  leaf(6, 6, 0.6, 0.9, '#5fae5a')
  if (sub === 0) for (const [a, d] of [[-5, -6], [0, -10], [5, -5]]) e(a, d, 4, 4.5, white, '#9aa98a', 1.2)
  else if (sub === 1) for (const [a, d] of [[-6, -5], [0, -11], [6, -4]]) poly('#6f8fe0', '#3f5fb0', 1.4, a - 4, d - 3, a + 4, d - 3, a + 2, d + 5, a - 2, d + 5)
  else if (sub === 2) {
    poly('#ffb070', '#c4682a', 1.6, 0, -18, 7, -6, 0, -2, -7, -6)
    poly('#ffc890', '#c4682a', 1.4, -9, -12, 0, -6, -4, -2)
    poly('#ffc890', '#c4682a', 1.4, 9, -12, 0, -6, 4, -2)
    e(0, -8, 2, 2, '#8a3a1a')
  } else for (const [a, d] of [[-5, -8], [5, -8], [-5, 0], [5, 0]]) e(a, d - 2, 5.5, 5.5, '#4fb85a', '#2f7a3a', 1.4)
}
function mushroom() {
  b(-4, -4, 8, 14, 3, '#fff6e6', ink, 1.6)
  c.beginPath()
  c.ellipse(0, -4, 13, 10, 0, Math.PI, 0)
  c.closePath()
  paint('#e2574a', ink, 1.8)
  for (const [a, d] of [[-6, -8], [3, -10], [7, -6]]) e(a, d, 2.2, 1.8, white)
}
function butterfly(open: boolean) {
  const w = open ? 1 : 0.45
  for (const side of [-1, 1]) {
    e(side * 7 * w, -4, 7 * w + 1, 6, '#ffb84a', '#b8701f', 1.2)
    e(side * 6 * w, 5, 5 * w + 1, 4.5, '#ff9fb0', '#b8506a', 1.2)
  }
  b(-1.5, -8, 3, 16, 1.5, '#4a3a2a')
  line('#4a3a2a', 1.2, -1, -8, -4, -13)
  line('#4a3a2a', 1.2, 1, -8, 4, -13)
}
function apple() {
  e(0, 2, 10, 9.5, '#e8463a', '#9c2a22', 1.8)
  e(-4, -1, 3, 2.5, '#ffffff77')
  line('#6a4a2a', 2, 0, -6, 2, -11)
  leaf(5, -9, 0.4, 0.6, '#5fae5a')
}
function chest(open: boolean) {
  e(0, 14, 26, 6, '#39694033')
  b(-22, -6, 44, 22, 4, '#b8763a', ink, 2)
  b(-22, -6, 44, 5, 1, '#d79a52')
  for (const a of [-14, 12]) b(a, -6, 4, 22, 1, '#e0b84a', '#9a7a2a', 1)
  if (open) {
    poly('#a8662a', ink, 2, -22, -6, 22, -6, 26, -24, -18, -24)
    for (let j = 0; j < 4; j++) coin(-10 + j * 7, -10 - (j % 2) * 4, 0.45)
  } else {
    c.beginPath()
    c.ellipse(0, -6, 22, 10, 0, Math.PI, 0)
    c.closePath()
    paint('#c8843f', ink, 2)
    b(-3, -6, 6, 8, 1, '#e0b84a', ink, 1.2)
  }
}
function blanket() {
  poly('#f6e9d0', ink, 2, -46, -10, 40, -14, 48, 16, -38, 20)
  for (let j = -3; j <= 3; j++) line('#e35a4a88', 4, -42 + j * 2 + 14 * (j + 3) / 1.6 - 18, -10, -36 + 14 * (j + 3) / 1.6 - 18, 18)
  for (const d of [-4, 8]) line('#e35a4a88', 4, -44, d, 46, d - 2)
  b(14, -16, 24, 16, 4, '#c8964a', ink, 1.8)
  line(ink, 2, 16, -16, 26, -26, 36, -16)
  e(-14, 2, 5, 5, '#e8463a', '#9c2a22', 1.2)
}
function bike(frame: number) {
  for (const a of [-22, 22]) {
    e(a, 0, 15, 15, '', ink, 3)
    e(a, 0, 13, 13, '', '#8a8d88', 1.5)
    for (let j = 0; j < 4; j++) line('#b8bcb6', 1, a, 0, a + Math.cos(j * 0.8 + frame * 0.4) * 12, Math.sin(j * 0.8 + frame * 0.4) * 12)
  }
  line('#e35a4a', 4, -22, 0, -4, -18, 14, -18, 22, 0)
  line('#e35a4a', 4, -4, -18, 0, 0, -22, 0)
  line('#e35a4a', 4, 14, -18, 16, -26)
  line(ink, 3, 10, -27, 22, -27)
  b(-12, -24, 14, 5, 2, '#4a3a2a')
  b(14, -14, 14, 10, 3, '#c8964a', ink, 1.2)
}
function pony(frame: number) {
  const k = frame ? 4 : -4
  for (const [a, d] of [[-16, k], [-8, -k], [12, k], [20, -k]]) b(a + d * 0.3, -6, 6, 22, 2, '#a8723a', ink, 1.4)
  e(0, -14, 28, 15, '#c8884a', ink, 2)
  e(-24, -16, 6, 10, '#7a4a2a', ink, 1.4)
  poly('#c8884a', ink, 2, 18, -22, 30, -44, 40, -40, 32, -16)
  e(36, -40, 9, 7, '#c8884a', ink, 1.8)
  e(41, -38, 3, 2.5, '#7a4a2a')
  e(34, -44, 1.6, 1.8, ink)
  for (let j = 0; j < 4; j++) e(24 + j * 3, -36 + j * 5, 3.5, 3, '#7a4a2a')
  b(-12, -30, 22, 8, 3, '#e35a4a', ink, 1.6)
}
function bun(x: number, y: number, burger = false) {
  if (burger) {
    b(x - 15, y + 3, 30, 9, 5, honey, ink, 2)
    b(x - 16, y, 32, 6, 3, '#7dc047', ink, 1.6)
    b(x - 16, y - 5, 32, 8, 4, '#99492b', ink, 1.5)
    poly('#ffdb3b', '', 0, x - 13, y - 4, x + 4, y + 2, x + 12, y - 5)
  }
  const v = y - (burger ? 8 : 0)
  b(x - 15, v - 9, 30, burger ? 14 : 21, [12, 12, 5, 5], '#f3a347', ink, 2)
  for (const [a, d] of [
    [-7, -2],
    [0, -5],
    [6, -1],
  ])
    e(x + a, v + d, 2, 1, '#fff3a8', '', 0, -0.3)
}
function root(x: number, y: number, z = 1) {
  at(x, y, z, () => {
    e(0, 0, 13, 12, '#ffdda2', '#955d38')
    for (let i = 0; i < 6; i++) e(7 * Math.cos(i * 1.047), 7 * Math.sin(i * 1.047), 2, 2.3, '#b77448')
    e(0, 0, 2, 2, ink)
  })
}
function berry(x: number, y: number, z = 1) {
  at(x, y, z, () => {
    e(0, 2, 10, 12, '#e9443b', '#923529', 1.6)
    leaf(-4, -8, -0.43, 0.75)
    leaf(4, -8, 0.43, 0.75)
    for (let j = 0; j < 5; j++) e((j % 3) * 5 - 4, j < 3 ? 1 : 6, 1, 1.5, '#ffdb74')
  })
}
function sprig(x: number, y: number, col = '#4f9d5a', k = 1) {
  at(x, y, k, () => {
    line('#3c7a45', 2, 0, 10, 0, -10)
    for (let j = 0; j < 3; j++) {
      leaf(-6, -8 + j * 7, -0.9, 0.7, col)
      leaf(6, -5 + j * 7, 0.9, 0.7, col)
    }
  })
}
function mum(x: number, y: number, k = 1) {
  at(x, y, k, () => {
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6
      e(Math.cos(a) * 8, Math.sin(a) * 8, 6, 2.6, j % 2 ? '#ffd24a' : '#ffe27d', '', 0, a)
    }
    e(0, 0, 4.5, 4.5, '#e49a1f')
  })
}
function osm(x: number, y: number, k = 1) {
  at(x, y, k, () => {
    leaf(-3, 4, -0.6, 1.1, '#3f7f4b')
    leaf(5, 5, 0.5, 1.0, '#5f9b4c')
    for (const [a, d] of [
      [-5, -4],
      [3, -7],
      [6, 0],
      [-1, 1],
      [-7, 3],
    ])
      petal(a, d, 3.6, '#ffc24d', 4)
  })
}
function towel(x: number, y: number, k = 1) {
  at(x, y, k, () => {
    b(-14, -6, 28, 13, 5, '#d8f1ff', '#6f98b4', 1.8)
    b(-14, -1, 28, 3, 1, '#9fd0ee')
    line('#f0fbff', 2, -10, -3, 10, -3)
  })
}
function paperRoll(x: number, y: number, k = 1) {
  at(x, y, k, () => {
    b(-10, -6, 20, 14, 4, '#fdfbf5', '#a88f7a', 1.6)
    e(-10, 1, 4, 7, '#fdfbf5', '#a88f7a', 1.6)
    e(-10, 1, 1.6, 3.2, '#c9b7a3')
    line('#e4d8c9', 1.5, -4, 8, 8, 8)
  })
}
function bucket(x: number, y: number, k = 1) {
  at(x, y, k, () => {
    poly('#8aa9b8', ink, 1.8, -11, -7, 11, -7, 8, 11, -8, 11)
    e(0, -7, 11, 4, '#5fb9e0', ink, 1.6)
    c.beginPath()
    c.arc(0, -8, 11, Math.PI, 0)
    paint('', ink, 2)
  })
}
function lantern(x: number, y: number, k = 1, col = '#ff6b4a') {
  at(x, y, k, () => {
    b(-4, -19, 8, 5, 1, gold, ink, 1.3)
    e(0, 0, 13, 15, col, '#b0392b', 1.8)
    for (const d of [-7, 0, 7]) line('#ffb088', 1.4, d, -13, d, 13)
    b(-4, 14, 8, 4, 1, gold, ink, 1.3)
    line(gold, 2, 0, 18, 0, 25)
    petal(0, 0, 5, '#ffe3a8', 5)
  })
}
function item(i: number) {
  switch (i) {
    case 0:
      daisy(-1, -6, 10)
      break
    case 1:
      e(0, 1, 10, 13, white, '#b47845')
      e(-3, -5, 3, 4, '#fff')
      break
    case 2:
      berry(0, 0)
      break
    case 3:
      root(0, 0)
      break
    case 4:
      b(-12, -10, 24, 24, 7, '#fff3d6', ink)
      b(-9, -13, 18, 5, 2, honey, ink)
      label('✳', 0, 3, 13, '#cb8445')
      break
    case 5:
      poly('#ffc987', ink, 1.5, -14, -6, 14, -6, 4, 16, -4, 16)
      for (const x of [-8, 8, 0]) daisy(x, x ? -6 : -12, 6.5)
      line(red, 4, -6, 6, 5, 6)
      break
    case 6:
      b(-16, -2, 32, 13, 4, '#8ab8a1', ink)
      for (const x of [-8, 7]) e(x, -4, 6, 8, white, '#a87449', 1.5)
      line(green, 3, -14, 3, 14, 3)
      break
    case 7:
      b(-11, -10, 22, 24, 6, '#d64238', ink)
      b(-13, -13, 26, 7, 3, red, ink)
      b(-10, -2, 20, 10, 2, white)
      berry(0, 2, 0.4)
      break
    case 8:
      e(0, 5, 16, 10, white, ink)
      root(-5, 0, 0.69)
      root(6, -3, 0.72)
      break
    case 9:
      bun(0, 0)
      break
    case 10:
      e(0, 1, 15, 10, '#9d4829', ink)
      for (let x = -8; x <= 8; x += 7) line('#693120', 2, x - 3, 5, x + 2, -4)
      break
    case 11:
      bun(0, 0, true)
      break
    case 12:
      sprig(0, 0, '#5fb56a', 1.1)
      break
    case 13:
      mum(0, -2, 1)
      line('#3c7a45', 2, 0, 6, 1, 14)
      break
    case 14:
      osm(0, 0, 1.1)
      break
    case 15:
      line('#b48c4e', 3, -8, 10, 0, -4, 8, 10)
      sprig(-5, -2, '#9bb563', 0.7)
      sprig(5, -2, '#8fa85a', 0.7)
      b(-7, 4, 14, 5, 2, red, ink, 1.3)
      break
    case 16:
      b(-11, -6, 22, 18, [4, 4, 8, 8], '#fff1c8', ink, 1.8)
      e(0, -6, 11, 3.5, '#c8e39a', ink, 1.6)
      c.beginPath()
      c.arc(13, 2, 5, -1.3, 1.3)
      paint('', ink, 2.2)
      sprig(0, -3, '#73b05f', 0.45)
      break
    case 17:
      b(-11, -5, 22, 18, 5, '#f4b95e', ink, 1.8)
      b(-9, -11, 18, 7, 2, '#c9733c', ink, 1.6)
      e(0, 4, 6, 6, '#fff0c9')
      osm(0, 3, 0.5)
      break
    case 18:
      bucket(0, 0, 1)
      break
    case 19:
      towel(0, 0, 1)
      break
    case 20:
      paperRoll(0, 0, 1)
      break
    case 21:
      for (let j = 0; j < 7; j++) {
        const a = (j * Math.PI) / 3
        poly('#ffcc4d', '#c48a1f', 1.5, ...[0, 1, 2, 3, 4, 5].flatMap((k) => [(j ? Math.cos(a) * 11 : 0) + Math.cos(k * 1.047) * 5.6, (j ? Math.sin(a) * 11 : 0) + Math.sin(k * 1.047) * 5.6]))
      }
      e(2, 4, 4, 2.5, '#f0a21f')
      break
    case 22:
      b(-10, -5, 20, 18, 5, '#ffb53c', ink, 1.8)
      b(-9, -12, 18, 8, 2, '#8a5a30', ink, 1.6)
      b(-7, 0, 14, 7, 2, '#fff2c0')
      e(0, 3, 2.3, 2.3, '#e89928')
      break
    case 23:
      for (const [d, col] of [
        [-5, '#ff7f8f'],
        [0, '#ffd166'],
        [5, '#7fd6ff'],
      ] as [number, string][])
        b(-11 + d, -12 + d, 20, 22, 2, col, ink, 1.4)
      break
    case 24:
      b(-6, -6, 12, 20, 3, '#fff5d8', ink, 1.6)
      line('#8a6b3f', 1.5, 0, -6, 0, -11)
      e(0, -13, 4, 6, '#ffb52e', '#e3761c', 1.2)
      e(0, -12, 1.6, 3, '#fff2a6')
      break
    case 25:
      lantern(0, -2, 0.9)
      break
    case 26:
      e(0, 2, 11, 9, '#ffb347', '#b46f24', 1.6)
      e(-3, -1, 3, 2, '#ffe0a8')
      line('#b46f24', 2, 0, -6, 0, 12)
      break
    case 27:
      line('#c47b20', 2.5, 0, 14, 0, 0)
      poly('#ffb13b', '#b06a1c', 2, -12, -6, -3, -13, 6, -4, 13, -10, 10, 3, -2, 1, -10, 6)
      e(5, -6, 2, 2, '#fff2b7')
      break
    case 28:
      fish(0, 0, 1, '#7fb6d8')
      break
    case 29:
      line('#8a5a3a', 2.5, 0, 14, 0, -4)
      fish(0, -6, 1, '#d9823a')
      for (const x of [-6, 0, 6]) line('#7a3a1a', 1.5, x, -10, x + 2, -2)
      break
    case 30:
      line('#c9a23a', 2, 0, 14, 0, -6)
      for (let j = 0; j < 4; j++) e(j % 2 ? -4 : 4, -4 - j * 4, 3.5, 2.5, '#f0c75a', '#b8891f', 1)
      e(0, -15, 3.5, 2.5, '#f0c75a', '#b8891f', 1)
      break
    case 31:
      e(0, 2, 14, 9, '#e8a85a', ink, 1.8)
      e(-3, -1, 8, 4, '#f6cf8c')
      for (const x of [-6, 0, 6]) line('#b4722c', 1.4, x - 2, -2, x + 2, 2)
      break
    case 32:
      leaf(-4, 2, -0.4, 1.3, '#5fa858')
      leaf(4, -2, 0.6, 1.3, '#7cc46a')
      break
    case 33:
      b(-10, -8, 20, 20, 4, '#3f7a4f', ink, 1.6)
      b(-10, -13, 20, 6, 2, '#2f5a3a', ink, 1.4)
      e(0, 2, 5, 5, '#dff0c8')
      leaf(0, 2, 0.5, 0.5, '#5fa858')
      break
    case 34:
      for (const d of [-5, 5]) poly('#c7935a', ink, 1.4, d - 7, 9, d - 2, -8, d + 4, -8, d + 2, 9)
      break
    case 35:
      e(0, 2, 13, 9, '#f2bc70', ink, 1.8)
      e(0, 0, 6, 3.5, '#c43a5a')
      e(-4, -2, 2, 1.5, '#ffdede')
      break
    case 36:
      b(-9, -6, 18, 14, 4, '#fff4dc', ink, 1.6)
      e(0, -6, 9, 3, '#e3a22e')
      c.beginPath()
      c.arc(12, 0, 5, -1.3, 1.3)
      paint('', ink, 2.5)
      break
    case 37:
      // Jam toast: a golden slice with a spread of strawberry jam.
      b(-11, -10, 22, 20, 5, '#e8b56a', ink, 1.8)
      b(-8, -6, 16, 13, 4, '#f6dfa8')
      e(0, 0, 7, 5, '#c43a5a')
      e(-2, -2, 2, 1.4, '#ffdede')
      break
    case 38:
      // Milk: a glass bottle with a foil cap.
      b(-8, -6, 16, 20, 4, '#fffaf0', ink, 1.8)
      b(-5, -14, 10, 9, 2, '#fffaf0', ink, 1.8)
      b(-5, -16, 10, 4, 1, '#dfe7ea', ink, 1.2)
      e(-3, 2, 2, 5, '#ffffffaa')
      break
    case 39:
      // Cheese: a wedge with holes.
      poly('#f7d96a', ink, 1.8, -12, 8, 12, 8, 12, -2, -12, -10)
      poly('#f1be4a', '', 0, -12, 8, 12, 8, 12, 4, -12, 0)
      for (const [a, d] of [
        [-4, 1],
        [5, -1],
        [1, 5],
      ])
        e(a, d, 2.2, 1.8, '#e0a83a')
      break
    case 40:
      // Ice cream: two scoops on a waffle cone.
      poly('#e8b56a', ink, 1.8, -8, 0, 8, 0, 0, 14)
      line('#b8862a', 1, -4, 4, 4, 4)
      e(0, -4, 8, 7, '#fff1d6', ink, 1.6)
      e(-1, -11, 7, 6, '#ffb3c6', ink, 1.6)
      e(3, -14, 2, 2, '#e8463a')
      break
    case 41:
      // Milk tea: a tall cup with pearls and a straw.
      b(-8, -8, 16, 20, [3, 3, 6, 6], '#f1d2a8', ink, 1.8)
      b(-8, 0, 16, 12, [0, 0, 6, 6], '#c58a4c')
      for (const a of [-4, 0, 4]) e(a, 8, 1.8, 1.8, '#3a2a22')
      line(ink, 2, 2, -8, 6, -16)
      b(-10, -11, 20, 4, 2, '#dfe7ea', ink, 1.2)
      break
    case 42:
      // Raw wool: a fluffy fleece.
      for (const [a, d] of [
        [-7, 2],
        [0, -4],
        [7, 2],
        [-3, 5],
        [4, 5],
      ])
        e(a, d, 7, 6, '#fffaf0', ink, 1.4)
      break
    case 43:
      // Yarn: a wound ball with a loose end.
      e(0, 0, 11, 11, '#8fb2e0', ink, 1.8)
      for (let j = 0; j < 4; j++) line('#5f87c0', 1.5, -9 + j * 2, -6 + j * 3, 9 - j * 2, 6 - j * 2)
      line('#5f87c0', 1.8, 8, 8, 14, 12)
      break
    case 44:
      // Scarf: a striped band with fringes.
      b(-12, -5, 24, 10, 4, '#d94e5a', ink, 1.8)
      for (const a of [-7, -1, 5]) b(a, -5, 3, 10, 0, '#f6e9b0')
      for (const a of [-12, 12]) for (const d of [-3, 0, 3]) line(ink, 1.2, a, d, a + (a < 0 ? -4 : 4), d + 1)
      break
    case 45:
      // Chives: a bunch of long green blades tied with string.
      for (const a of [-6, -2, 2, 6]) line(a % 4 ? '#4f9a4a' : '#6fbe5a', 2.6, a * 0.6, 12, a, -14)
      b(-6, 2, 12, 4, 1, '#d8b06a', ink, 1)
      break
    case 46:
      // Dough: a soft pale ball dusted with flour.
      e(0, 3, 12, 9, '#fff4dc', ink, 1.8)
      e(-4, -1, 4, 2.5, '#ffffff')
      for (const [a, d] of [[6, 4], [-2, 7], [3, -2]]) e(a, d, 1.2, 1.2, '#e8d8b0')
      break
    case 47:
      // Filling: a bowl of green-flecked filling.
      e(0, 5, 13, 7, '#e8eef2', ink, 1.6)
      e(0, 1, 11, 4.5, '#c98a6a')
      for (const [a, d] of [[-5, 0], [2, 2], [6, -1], [-1, -2]]) e(a, d, 2, 1.2, '#4f9a4a')
      break
    case 48:
      // Raw dumplings: two pale crescents with pleats.
      for (const a of [-6, 6]) {
        c.beginPath()
        c.ellipse(a, 4, 9, 7, 0, Math.PI, 0)
        c.closePath()
        paint('#fffaf0', ink, 1.5)
        for (let k = -2; k <= 2; k++) line('#d8d0c0', 1, a + k * 3, -1, a + k * 3.4, -3)
      }
      break
    case 49:
      // Steamed dumplings in a little bamboo basket.
      e(0, 6, 13, 6, '#c8964a', ink, 1.6)
      b(-13, 0, 26, 7, 2, '#d8a85a', ink, 1.4)
      for (const a of [-6, 0, 6]) {
        c.beginPath()
        c.ellipse(a, 0, 5, 5, 0, Math.PI, 0)
        c.closePath()
        paint('#fffcf2', ink, 1.2)
      }
      line('#ffffffaa', 1.5, -4, -10, -2, -16)
      line('#ffffffaa', 1.5, 3, -9, 5, -15)
      break
    case 50:
      // Pan-fried dumplings: golden bottoms on a plate.
      e(0, 6, 14, 6, '#ffffff', ink, 1.4)
      for (const a of [-7, 0, 7]) {
        e(a, 4, 5, 3, '#d89a3a')
        c.beginPath()
        c.ellipse(a, 3, 5, 6, 0, Math.PI, 0)
        c.closePath()
        paint('#fff4dc', ink, 1.2)
      }
      break
    case 51:
      // Tangyuan: white rice balls in a bowl of sweet soup.
      e(0, 5, 13, 7, '#e86a5a', ink, 1.6)
      e(0, 1, 11, 4, '#ffe8c8')
      for (const [a, d] of [[-5, 0], [1, -1], [6, 1], [-1, 3]]) e(a, d, 3.4, 3.2, '#ffffff', '#d8d0c0', 0.8)
      break
    case 52:
      // Clay: a wet reddish lump with finger marks.
      e(0, 4, 13, 9, '#b8643a', ink, 1.8)
      e(-3, 0, 7, 4, '#d0804e')
      for (const a of [-4, 1, 6]) line('#8a4a2a', 1.2, a, 2, a + 1, 8)
      break
    case 53:
      // A cup blank: unfired, pale and matte.
      b(-8, -6, 16, 16, [2, 2, 6, 6], '#d8ccb8', ink, 1.6)
      e(0, -6, 8, 3, '#c8bca8', ink, 1.2)
      break
    case 54:
      // A clay cup: fired, a glossy celadon glaze and a darker rim.
      b(-8, -6, 16, 16, [2, 2, 6, 6], '#8fc8b8', ink, 1.6)
      e(0, -6, 8, 3, '#5a9a8a', ink, 1.2)
      line('#ffffffaa', 1.5, -5, -2, -5, 6)
      b(-8, 6, 16, 4, 2, '#c87a4a', ink, 1)
      break
    case 55:
      // A terracotta flower pot with a rim.
      poly('#d0703a', ink, 1.8, -10, -4, 10, -4, 7, 11, -7, 11)
      b(-12, -8, 24, 6, 2, '#e0844a', ink, 1.6)
      line('#a85a2a', 1.2, -6, 2, 6, 2)
      break
    case 56:
      // A vase of flowers: a blue vase with a little bouquet.
      for (const [a, col] of [[-6, '#ff8fb0'], [0, '#ffd166'], [6, '#ffffff']] as [number, string][]) {
        line('#4f9a4a', 1.5, a * 0.4, -2, a, -10)
        e(a, -12, 3.6, 3.6, col, ink, 0.8)
      }
      e(0, 6, 8, 8, '#5f8fd0', ink, 1.6)
      b(-4, -4, 8, 6, 2, '#5f8fd0', ink, 1.2)
      line('#ffffffaa', 1.5, -4, 2, -4, 9)
      break
    case 62:
      // A golden pumpkin with a curly stem.
      for (const a of [-7, 7]) e(a, 3, 7, 9, '#f0a830', ink, 1.4)
      e(0, 3, 8, 10, '#ffbe3a', ink, 1.6)
      line('#6a8a3a', 2.5, 0, -6, 2, -11)
      line('#7aa84a', 1.5, 2, -10, 6, -12)
      line('#ffe08a', 1.5, -3, -2, -3, 8)
      break
    case 57:
      // Hand-pulled noodles: a coil of long pale strands.
      for (let k = 0; k < 4; k++) e(0, 4 - k * 1.5, 12 - k * 2.4, 6 - k, '', k % 2 ? '#e8d8a8' : '#f8ecc8', 2.2)
      e(0, 4, 13, 7, '', ink, 1.2)
      break
    case 58:
      // Scallions: a bunch with white roots and green tops.
      for (const a of [-4, 0, 4]) {
        line('#f4f4e8', 3, a, 12, a, 2)
        line(a ? '#6fbe5a' : '#4f9a4a', 3, a, 2, a * 1.8, -14)
      }
      b(-6, 4, 12, 3, 1, '#c8a06a')
      break
    case 59:
    case 60:
    case 61:
      // A bowl of noodles: clear soup (plain), glossy with green scallion oil, or with a fried egg on top.
      e(0, 6, 14, 7, i === 59 ? '#f4f4ec' : i === 60 ? '#e8c890' : '#f4f4ec', ink, 1.6)
      e(0, 1, 12, 4.5, i === 59 ? '#f0e0b0' : i === 60 ? '#c8904a' : '#f0d8a0')
      for (const a of [-6, -2, 2, 6]) line('#fff4d0', 1.6, a - 2, 0, a + 2, 3)
      if (i === 59) for (const a of [-4, 3]) e(a, -1, 2, 1.2, '#6fbe5a')
      if (i === 60) for (const a of [-6, -1, 4, 7]) e(a, -1, 2.2, 1.2, '#3f8a3a')
      if (i === 61) {
        e(2, -1, 6, 4, '#ffffff', ink, 1)
        e(2, -1.5, 2.4, 2, '#ffb43a')
      }
      b(-14, 6, 28, 3, 1, i === 60 ? '#c8584a' : '#5f8fd0')
      break
  }
}
const j2 = (x: number) => (x < 0 ? '#7fb6d8' : x > 20 ? '#9fc8e0' : '#6fa8cf')
function fish(x: number, y: number, k = 1, col = '#7fb6d8') {
  at(x, y, k, () => {
    e(0, 0, 13, 7, col, ink, 1.6)
    poly(col, ink, 1.6, 9, 0, 17, -6, 17, 6)
    e(-5, -1, 1.8, 1.8, ink)
    line('#ffffff88', 1.5, -3, -3, 4, -3)
  })
}
// Windmill blades, drawn by the scene so they can turn with the wind.
export function windmillBlades() {
  return canvas(
    200,
    200,
    () => {
      c.translate(100, 100)
      for (let j = 0; j < 4; j++)
        at(0, 0, 1, () => {
          b(-4, -92, 8, 92, 3, '#8d5a3a', ink, 2)
          b(2, -88, 24, 70, 4, '#fff1d0', ink, 2)
          for (let k = 0; k < 4; k++) line('#c9a26a', 1.5, 4, -84 + k * 17, 24, -84 + k * 17)
        }, (j * Math.PI) / 2)
      e(0, 0, 11, 11, wood, ink, 2.5)
      e(0, 0, 4, 4, honey)
    },
    1.5,
  )
}
// Cable car pieces: a tower, a stretch of wire and a gondola.
export function cableTower() {
  return canvas(
    60,
    180,
    () => {
      c.translate(30, 176)
      for (const a of [-14, 14]) line('#6a4a3a', 5, a, 0, a * 0.5, -170)
      for (let j = 0; j < 5; j++) line('#8a6a4a', 3, -14 + j * 1.4, -20 - j * 32, 14 - j * 1.4, -20 - j * 32)
      b(-20, -176, 40, 10, 3, '#8a6a4a', ink, 2)
    },
    1.5,
  )
}
export function cableWire() {
  return canvas(60, 8, () => {
    line('#4a3a2a', 3, 0, 4, 60, 4)
    line('#a89a8a', 1, 0, 3, 60, 3)
  })
}
export function gondola() {
  return canvas(
    56,
    64,
    () => {
      c.translate(28, 6)
      line('#4a3a2a', 3, 0, 0, 0, 14)
      e(0, 0, 5, 5, '#8a6a4a', ink, 2)
      b(-22, 14, 44, 38, 8, '#e35a4a', ink, 2.5)
      b(-18, 20, 36, 14, 3, '#fff1d0', ink, 1.5)
      b(-22, 42, 44, 10, 4, '#b84030', ink, 2)
    },
    1.5,
  )
}
// Dock crane that unloads arrivals by itself.
export function craneSprite() {
  return canvas(
    160,
    170,
    () => {
      c.translate(40, 160)
      b(-26, -14, 52, 14, 4, '#4a4d49', ink, 2.5)
      b(-9, -120, 18, 108, 3, '#e3b23a', ink, 2.5)
      for (let j = 0; j < 6; j++) line('#b8891f', 2, -8, -112 + j * 18, 8, -100 + j * 18)
      line('#e3b23a', 9, 0, -118, 100, -138)
      line('#b8891f', 2, 0, -108, 96, -130)
      line('#4a3a2a', 2.5, 92, -136, 92, -70)
      poly('#4a4d49', ink, 2, 80, -70, 104, -70, 100, -56, 84, -56)
      e(0, -118, 8, 8, '#4a4d49', ink, 2)
    },
    1.5,
  )
}
export function sailboat(k = 1) {
  return canvas(
    120,
    110,
    () => {
      c.translate(60, 100)
      at(0, 0, k, () => {
        poly('#b86339', ink, 3, -50, -8, 46, -8, 36, 10, -40, 10)
        line('#5a3a2a', 3, 2, -8, 2, -82)
        poly('#fff6e0', ink, 2.5, 5, -78, 42, -14, 5, -14)
        poly('#ffd27a', ink, 2.5, -1, -70, -34, -14, -1, -14)
        e(0, 12, 50, 7, '#ffffff33')
      })
    },
    1.5,
  )
}
export function glyph(name: string, size = 40) {
  return canvas(
    size,
    size,
    () => {
      c.translate(size / 2, size / 2)
      c.scale(size / 40, size / 40)
      switch (name) {
        case 'money':
          coin(0, -1, 1.2)
          break
        case 'bag':
          basket(0, 0, 1.04)
          petal(8, -5, 5)
          break
        case 'close':
          line(dark, 3.5, -8, -8, 8, 8)
          line(dark, 3.5, 8, -8, -8, 8)
          break
        case 'settings':
          for (let j = 0; j < 8; j++) at(0, 0, 1, () => b(-3.5, -15, 7, 8, 2, dark), (j * Math.PI) / 4)
          e(0, 0, 12, 12, dark)
          e(0, 0, 6, 6, white)
          break
        case 'mute':
        case 'speaker':
          poly(dark, '', 0, -15, -5, -9, -5, -1, -12, -1, 12, -9, 5, -15, 5)
          if (name === 'mute') {
            line(red, 3, 5, -5, 15, 5)
            line(red, 3, 5, 5, 15, -5)
          } else
            for (let i = 0; i < 2; i++) {
              c.beginPath()
              c.arc(-2, 0, 9 + i * 6, -0.78, 0.78)
              paint('', dark, 3)
            }
          break
        case 'map':
          poly('#bddd87', dark, 2, -15, -9, -6, -13, 5, -9, 15, -13, 15, 10, 5, 14, -6, 10, -15, 14)
          line('#fff2c0', 2, -6, -11, -6, 9)
          line(white, 2, 5, -6, 5, 12)
          e(4, -6, 7, 7, red, ink, 1.5)
          poly(red, '', 0, -2, -3, 4, 5, 10, -3)
          e(4, -6, 3, 3, white)
          break
        case 'team':
          at(-6, 4, 0.61, () => head(1))
          at(6, -1, 0.66, () => head(0))
          break
        case 'upgrade':
          for (const i of [-5, 5]) {
            poly(i < 0 ? '#ffdb5e' : '#f3932b', '#934821', 2, -14, i + 2, 0, i - 8, 14, i + 2, 14, i + 9, 0, i, -14, i + 9)
          }
          break
        case 'star':
          petal(0, 0, 14, '#ffd865')
          break
        case 'boat':
          at(0, 2, 0.17, () => boat(0, 0, 1))
          break
        case 'gear':
          for (let j = 0; j < 8; j++) at(0, 0, 1, () => b(-3.5, -15, 7, 8, 2, '#7a5a3a'), (j * Math.PI) / 4)
          e(0, 0, 12, 12, '#7a5a3a')
          e(0, 0, 6, 6, honey)
          break
        case 'music':
          line(dark, 3.5, -2, 10, -2, -12, 12, -15, 12, 7)
          e(-7, 10, 6, 5, dark)
          e(7, 7, 6, 5, dark)
          break
        case 'crowd':
          at(-7, 4, 0.5, () => head(2))
          at(7, 4, 0.5, () => head(5))
          at(0, -2, 0.56, () => head(1))
          break
        case 'lock':
          b(-10, -2, 20, 16, 4, '#7a5a3a', ink, 1.5)
          c.beginPath()
          c.arc(0, -4, 7, Math.PI, 0)
          paint('', ink, 3.5)
          e(0, 6, 2.5, 2.5, honey)
          break
        case 'check':
          line('#2f8a5b', 4.5, -12, 0, -3, 9, 13, -9)
          break
        default:
          if (name.startsWith('i')) item(+name.slice(1))
          else petal(0, 0, 14)
      }
    },
    2,
  )
}
function rng(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
type Tree = [string, string, string, string]
const greens: Tree = ['#387a48', '#64a949', '#91c84b', '#b6db61']
const pinks: Tree = ['#b95e5d', '#e68572', '#ffa18b', '#ffc4aa']
function tree(x: number, y: number, z = 1, co: Tree = greens, blossom = false) {
  at(x, y, z, () => {
    e(4, 3, 41, 11, '#39694040')
    b(-7, -46, 15, 47, 6, '#ab7344', ink)
    line('#764831', 3, 0, -12, 13, -32)
    for (const [a, d, r] of [
      [-21, -41, 25],
      [17, -37, 27],
      [0, -64, 31],
      [-20, -60, 19],
      [26, -56, 19],
      [0, -44, 21],
    ]) {
      e(a, d + 3, r, r * 0.9, co[0])
      e(a, d - 1, r, r * 0.86, co[1])
      e(a - 2, d - 7, r * 0.93, r * 0.7, co[2])
      e(a - 7, d - 12, r * 0.55, r * 0.37, co[3])
    }
    for (let a = -30; a <= 31; a += 16) {
      leaf(a, -45 + Math.sin(a) * 16, -0.45, 0.6, co[3])
      if (blossom) petal(a, -49 + Math.cos(a) * 18, 4, '#ffead9')
    }
  })
}
function pine(x: number, y: number, z = 1, co: Tree = ['#2c6a4a', '#3e8a5c', '#57a56c', '#8cc98b']) {
  at(x, y, z, () => {
    e(2, 3, 30, 9, '#2a4f3a40')
    b(-5, -30, 10, 32, 3, '#7b4f33', ink)
    for (let j = 0; j < 4; j++) {
      const w = 44 - j * 9,
        yy = -24 - j * 20
      poly(co[j % 3], '#245b44', 2, -w, yy, 0, yy - 34, w, yy)
    }
    e(-8, -70, 6, 3, co[3])
  })
}
function fence(x: number, y: number, n: number, col = '#efbe77', post = '#ffdb94') {
  for (const i of [0, 14]) b(x, y - i, n * 27, 8, 2, col, '#9b683e', 1.5)
  for (let i = 0; i <= n; i++) b(x + i * 27 - 5, y - 22, 11, 37, 4, post, '#a16d40', 1.6)
}
function cottage(x: number, y: number, k = 1, roof = '#cd5436', wall = '#fff1c0') {
  at(x, y, k, () => {
    e(0, 0, 87, 15, '#56763844')
    b(-62, -72, 124, 72, 3, wall, '#935c40', 3)
    for (const a of [-54, 48]) b(a, -60, 6, 61, 1, wood)
    b(-37, -43, 30, 43, 4, '#a8643f', ink)
    b(-34, -40, 24, 40, 4, '#cb8051')
    e(-14, -20, 2.8, 2.8, '#ffdc67')
    b(10, -42, 27, 25, 4, '#5d9890', wood, 4)
    line('#ffdf98', 3, 24, -41, 24, -18)
    line('#ffdf98', 3, 12, -30, 35, -30)
    b(28, -116, 18, 48, 2, wood, ink)
    b(25, -119, 24, 8, 2, honey, ink)
    poly(roof, '#843e2f', 3, -79, -55, -48, -105, 48, -105, 79, -55)
    for (let j = 0; j < 4; j++)
      b(-50 - j * 8, -104 + j * 13, 100 + j * 16, 14, 6, j % 2 ? roof : '#f38a52', '#b95336', 2)
    for (const a of [-55, -42, 44, 55]) daisy(a, -14, 7)
  })
}
function townhouse(x: number, y: number, k = 1, wall = '#f0c9a0', roof = '#8b4a3b') {
  at(x, y, k, () => {
    e(0, 0, 80, 14, '#4a3a2a44')
    b(-60, -120, 120, 120, 3, wall, '#7a4a35', 3)
    for (let j = 0; j < 2; j++)
      for (const a of [-40, -8, 24]) {
        b(a, -108 + j * 46, 18, 26, 3, '#6a9fb0', '#5a3d2e', 2.5)
        line('#dff6ff', 2, a + 9, -106 + j * 46, a + 9, -84 + j * 46)
      }
    b(-14, -42, 28, 42, [8, 8, 0, 0], '#6d3f2c', ink)
    b(-64, -126, 128, 10, 3, roof, '#5f3327', 2.5)
    for (let j = 0; j < 8; j++) b(-64 + j * 16, -134, 16, 10, 2, j % 2 ? roof : '#a65a46', '#5f3327', 1.5)
    b(-64, -70, 128, 8, 2, '#d9a87c', '#7a4a35', 2)
    for (const a of [-50, 32]) {
      b(a, -96, 20, 8, 3, '#7d9b5a', ink, 1.5)
      daisy(a + 5, -102, 5, '#ff9b7a')
      daisy(a + 15, -103, 5)
    }
  })
}
function lilypad(x: number, y: number, z = 1) {
  at(x, y, z, () => {
    e(0, 3, 19, 11, '#348c79')
    e(0, 0, 19, 11, '#74bf66')
    poly('#55bfb1', '', 0, 1, 1, 20, -6, 19, 5)
    leaf(-7, -3, -0.23, 0.7, '#a3d97a')
  })
}
export function boat(x: number, y: number, k = 1, title = false) {
  at(x, y, k, () => {
    e(0, 10, 97, 14, '#267c7277')
    line('#eefff2', 2, -115, 14, -67, 14)
    line('#eefff2', 2, 49, 20, 111, 20)
    poly('#b86339', ink, 3, -98, -13, -34, -21, 83, -13, 103, -16, 74, 10, -69, 10)
    line('#fbc26b', 5, -94, -12, -66, -6, 68, -6, 99, -14)
    for (const a of [-42, 43]) b(a, -67, 5, 58, 1, '#965137', ink)
    b(-55, -62, 110, 45, 7, '#ffe6a1', ink, 3)
    if (title) label(t('app.title'), 0, -39, 22, green)
    else for (let i = -1; i < 2; i++) petal(i * 28, -40, 10)
    poly('#31816b', ink, 3, -67, -57, -49, -79, 43, -79, 65, -57)
    for (let j = -3; j < 4; j++) b(j * 17 - 9, -61, 18, 9, 4, j % 2 ? '#55a68a' : '#489984', '#245e50')
    for (const j of [-1, 1]) {
      e(j * 59, -41, 8, 12, '#fa6942', ink)
      line(gold, 2, j * 59, -30, j * 59, -24)
    }
  })
}
// The ferry seen from the side during a voyage, with room for the player on deck.
export function ferryBoat(title = false) {
  return canvas(300, 150, () => boat(150, 112, 1.25, title), 2)
}
function rock(x: number, y: number, k = 1) {
  at(x, y, k, () => {
    e(2, 4, 22, 7, '#55684044')
    poly('#9aa49a', '#5e6a5c', 2, -20, 4, -14, -10, -2, -14, 12, -11, 20, 0, 14, 7, -12, 8)
    line('#d6dcd3', 2, -10, -4, -2, -8)
  })
}
function bunting(x: number, y: number, n: number, cols = ['#ff7a6b', '#ffd166', '#7ec8ff', '#9be28a']) {
  c.beginPath()
  c.moveTo(x, y)
  c.quadraticCurveTo(x + n * 17, y + 26, x + n * 34, y)
  paint('', '#8a5a3a', 2.5)
  for (let j = 0; j < n * 2; j++) {
    const tt = (j + 0.5) / (n * 2),
      px = x + tt * n * 34,
      py = y + 2 * (1 - tt) * tt * 26
    poly(cols[j % 4], '#5a3a2a', 1.2, px - 7, py, px + 7, py, px, py + 15)
  }
}
export type Palette = {
  water: string
  wave: string
  foam: string
  edge: string
  soil: string
  grass: [string, string, string]
  tuft: [string, string]
  sand: [string, string, string]
  trees: Tree
  blossom: Tree
  sky: string
}
export const palettes: Palette[] = [
  {
    water: '#65c9b9',
    wave: '#49b3a81f',
    foam: '#dbfff546',
    edge: '#bcf4ce',
    soil: '#d6a361',
    grass: ['#92bc58', '#b7d968', '#c6e57c'],
    tuft: ['#9cc95a55', '#ecf79f88'],
    sand: ['#b6cc66', '#f4cd83', '#ffe3a6'],
    trees: greens,
    blossom: pinks,
    sky: '#65c9b9',
  },
  {
    water: '#7fd0c4',
    wave: '#5bb8a81f',
    foam: '#e2fff446',
    edge: '#d8f0b0',
    soil: '#c49a5a',
    grass: ['#a8c25a', '#c9d96a', '#dde98a'],
    tuft: ['#9db85055', '#f4f6a888'],
    sand: ['#b9b56a', '#e9d39a', '#f7e8b8'],
    trees: ['#5f8f3e', '#86b04a', '#aacb55', '#cfe27a'],
    blossom: ['#b59a3a', '#e3c24e', '#f3d86a', '#fff0a8'],
    sky: '#7fd0c4',
  },
  {
    water: '#6fb7e4',
    wave: '#4f9fd41f',
    foam: '#e6f7ff56',
    edge: '#d9ecd2',
    soil: '#c7a27a',
    grass: ['#8fc27e', '#aed69a', '#c6e6b4'],
    tuft: ['#8ab87a55', '#e8f8dc88'],
    sand: ['#b4a98c', '#e8d7b6', '#f6ead2'],
    trees: ['#2f6f58', '#48916c', '#6aae7e', '#a5d49a'],
    blossom: ['#b97a90', '#e59bb0', '#ffb9cb', '#ffd9e3'],
    sky: '#6fb7e4',
  },
  {
    water: '#5fb0b8',
    wave: '#3f98a01f',
    foam: '#dff8fb46',
    edge: '#e9d6b4',
    soil: '#b98558',
    grass: ['#c9b58a', '#d8c69c', '#e3d3ad'],
    tuft: ['#b5a37a66', '#f3e8c888'],
    sand: ['#a79782', '#d8c2a0', '#ead9bc'],
    trees: ['#4e8a4a', '#78b05a', '#a0c95f', '#c9df7c'],
    blossom: ['#c0613f', '#e88a55', '#ffad73', '#ffd1a3'],
    sky: '#5fb0b8',
  },
  {
    water: '#1f2f5a',
    wave: '#3a4f8a33',
    foam: '#7f8fd04a',
    edge: '#3c4a62',
    soil: '#4a3b4a',
    grass: ['#3e5a52', '#4a6c5e', '#577a66'],
    tuft: ['#5c8a7055', '#8fb89a55'],
    sand: ['#4c5060', '#6b6a74', '#7d7a86'],
    trees: ['#1f3d3a', '#2c5a4e', '#3b7260', '#5a9a7a'],
    blossom: ['#5a2f4a', '#8a4a6a', '#b06a8a', '#d08aa8'],
    sky: '#1f2f5a',
  },
  {
    // Fishing pier: deep sea, pale sand, driftwood greens.
    water: '#3f8fc9',
    wave: '#2f78b21f',
    foam: '#e8f6ff66',
    edge: '#f2e3b8',
    soil: '#d9b57a',
    grass: ['#d8c98a', '#e6d9a0', '#efe4b6'],
    tuft: ['#c9b56a55', '#fff0c088'],
    sand: ['#c0ad7f', '#eedcb0', '#f7ebcb'],
    trees: ['#3f8f6a', '#5fae7a', '#88c58a', '#b7dba0'],
    blossom: ['#8aa0b8', '#a9bcd2', '#c7d6e6', '#e3edf5'],
    sky: '#3f8fc9',
  },
  {
    // Windmill village: wheat gold under a bright sky.
    water: '#6cc3d8',
    wave: '#4fb0c81f',
    foam: '#eafaff46',
    edge: '#cfe49c',
    soil: '#c99a5c',
    grass: ['#d9b94a', '#e7c95c', '#f0d873'],
    tuft: ['#c9a84055', '#fff0a088'],
    sand: ['#b9a860', '#efd58e', '#f8e6b0'],
    trees: ['#4f8a3a', '#75ad48', '#9fc95a', '#c8df7e'],
    blossom: ['#b9a84a', '#d9c45e', '#ecd87c', '#f8ebb0'],
    sky: '#6cc3d8',
  },
  {
    // Tea terraces: misty greens and lavender haze.
    water: '#7fb8c9',
    wave: '#5fa0b41f',
    foam: '#e8f8ff46',
    edge: '#cfe8c8',
    soil: '#9f8a62',
    grass: ['#6fa86a', '#8fc07a', '#a9d48e'],
    tuft: ['#6a9a5a55', '#dff5d088'],
    sand: ['#a79c80', '#d9cbaa', '#ebe0c6'],
    trees: ['#2f6f4a', '#4a9160', '#6fb07a', '#a0cf98'],
    blossom: ['#8a7a9a', '#aa98b8', '#c8bad4', '#e4dcea'],
    sky: '#7fb8c9',
  },
  // The town (1.18.0): fresh spring green with a clear blue bay.
  {
    water: '#6cc6d8',
    wave: '#4ab0c81f',
    foam: '#e2fbff56',
    edge: '#d4f0c0',
    soil: '#cda46a',
    grass: ['#86c062', '#a8d878', '#c0e890'],
    tuft: ['#88c05a55', '#f0fab088'],
    sand: ['#c0c070', '#ecd6a0', '#f8e8c0'],
    trees: greens,
    blossom: pinks,
    sky: '#6cc6d8',
  },
  // 守护田园 (1.20.0): warm late-summer meadow by a quiet river.
  {
    water: '#72c2c8',
    wave: '#4ab0b81f',
    foam: '#e2fbf856',
    edge: '#e0eab8',
    soil: '#c89a5a',
    grass: ['#9cc05a', '#b8d470', '#cce48a'],
    tuft: ['#9cc05a55', '#f4f6b088'],
    sand: ['#c8b870', '#ecd6a0', '#f8e8c0'],
    trees: greens,
    blossom: pinks,
    sky: '#72c2c8',
  }
]
// One canvas for the whole region. The renderer slices it into chunks.
export function terrain(r: number, open: string[] = []) {
  const reg = regions[r],
    pal = palettes[r],
    W = reg.w * X,
    H = HEIGHT * Y,
    M = 300
  return canvas(W + 2 * M, H + 2 * M, () => {
    c.translate(M, M)
    const random = rng(8715 + r * 977)
    b(-M, -M, W + 2 * M, H + 2 * M, 0, pal.water)
    for (let i = 0; i < Math.floor(W / 1.3); i++) {
      const x = random() * (W + 2 * M) - M,
        y = random() * (H + 2 * M) - M
      b(x, y, random() * 38 + 6, 2 + random() * 5, 3, i % 2 ? pal.wave : pal.foam)
    }
    if (r === 4) for (let i = 0; i < 140; i++) e(random() * (W + 2 * M) - M, random() * (H + 2 * M) - M, 1.4, 1.4, '#ffffff' + (i % 3 ? '66' : 'cc'))
    const pads = Math.max(4, (W / 420) | 0)
    for (let i = 0; i < pads; i++) {
      const a = random() * W,
        j = i % 2 ? 690 + random() * 60 : 10 + random() * 50
      if (r === 4) continue
      lilypad(a, j)
      lilypad(a + 34, j + 14, 0.7)
      petal(a - 5, j - 7, 9, r === 2 ? '#ffd6e0' : '#ffc6cd')
    }
    const left = 58,
      right = W - 58
    // The scene-wide patterns (terraces, field stripes, sand, cobbles) cover the working core only; the
    // open land east of it is painted by wilds() (1.14.0).
    const coreRight = r === 0 ? right : Math.min(right, reg.core * X)
    b(left, 66, right - left, 607, 108, pal.edge, pal.edge, 4)
    b(left + 2, 68, right - left - 4, 599, 104, '#a9744a')
    b(left + 2, 65, right - left - 4, 590, 104, pal.soil)
    b(left + 2, 57, right - left - 4, 584, 104, pal.grass[0])
    b(left + 4, 51, right - left - 8, 579, 104, pal.grass[1])
    b(left + 12, 58, right - left - 24, 563, 100, pal.grass[2])
    if (r === 7)
      for (let k = 0; k < 6; k++) {
        b(left + 30 + k * 8, 100 + k * 82, coreRight - left - 60 - k * 16, 44, 18, k % 2 ? '#86b872' : '#6fa86a')
        line('#9a8a6a', 3, left + 30 + k * 8, 144 + k * 82, coreRight - 30 - k * 8, 144 + k * 82)
        for (let x = left + 60; x < coreRight - 60; x += 46) e(x + (k % 2) * 23, 122 + k * 82, 15, 8, '#4f9a4a', '#2f6a3a', 1.2)
      }
    if (r === 6)
      for (let y = 96; y < 560; y += 30) {
        line(y % 60 ? '#c9a63a66' : '#f4de8a66', 8, left + 24, y, coreRight - 24, y)
        for (let x = left + 40 + (y % 60 ? 15 : 0); x < coreRight - 40; x += 30) line('#b8891f', 1.5, x, y - 9, x, y + 4)
      }
    if (r === 5) {
      b(left + 12, 58, coreRight - left - 24, 563, 100, '#f0e2bd')
      for (let i = 0; i < W * 1.2; i++) {
        const x = left + 20 + random() * (coreRight - left - 40),
          y = 70 + random() * 540
        e(x, y, 4 + random() * 5, 2.5 + random() * 2, i % 3 ? '#e2cfa0' : '#fff4d8', '#cbb688', 0.6)
      }
      for (let x = left + 40; x < coreRight - 60; x += 420) {
        for (let j = 0; j < 6; j++) b(x + j * 14, 120, 13, 46, 2, j % 2 ? '#cd8849' : '#db9950', '#ae6d3e', 1)
        e(x + 42, 146, 8, 5, '#ffffff66')
      }
    }
    if (r === 1)
      for (let k = 0; k < 4; k++) {
        b(left + 40 + k * 10, 120 + k * 120, coreRight - left - 80 - k * 20, 50, 20, k % 2 ? '#bfd27a' : '#a9c364')
        line('#8da05a', 2, left + 40 + k * 10, 170 + k * 120, coreRight - 40 - k * 10, 170 + k * 120)
      }
    if (r === 3) {
      b(left + 12, 58, coreRight - left - 24, 563, 100, '#d6c6a6')
      for (let i = 0; i < W * 1.4; i++) {
        const x = left + 20 + random() * (coreRight - left - 40),
          y = 70 + random() * 540
        e(x, y, 6 + random() * 5, 3.5 + random() * 2.5, i % 3 ? '#c9b48e' : '#e5d6b8', '#b9a384', 0.8)
      }
    }
    for (let i = 0; i < W * 1.6; i++) {
      const x = random() * (right - left - 60) + left + 30,
        y = 86 + random() * 523
      if ((r === 3 || r === 5) && y > 150 && y < 560) continue
      if (i % 5) e(x, y, random() * 6 + 2, random() * 2 + 1, i % 3 ? pal.tuft[0] : pal.tuft[1])
      else {
        line(pal.grass[0], 1.8, x - 3, y - 2, x, y + 2, x + 2, y - 4)
        if (i % 20 === 0 && r !== 4) petal(x + 6, y - 2, 4, i % 40 ? white : '#ffae6d')
        if (i % 20 === 0 && r === 4) e(x + 6, y - 2, 2.5, 2.5, '#ffe9a0')
      }
    }
    // The town (1.18.0) is an open meadow for the player to build on: only the cobbled square by the
    // pier, a notice board and a ring of trees; everything else comes from the build layer.
    if (r === TOWN) {
      townGround(random, W, pal)
      return
    }
    // 守护田园 (1.20.0): three dirt paths through the meadow to the pumpkin field and its storehouse.
    if (r === GUARD) {
      guardGround(random, W, pal)
      return
    }
    // Packed sand paths (1.14.0: winding instead of straight lanes). They still pass under every
    // station row, so nothing in the working core moves; the open land east of the core gets its own
    // paths in estate() and wilds().
    const far = Math.min(right - 60, reg.core * X - 58)
    const lane = (pts: number[][], half: number, upright = false) => {
      const way = smooth(pts)
      for (const [w, col] of [
        [half + 4, pal.sand[0]],
        [half, pal.sand[1]],
        [half - 4, pal.sand[2]],
      ] as [number, string][])
        for (const [x, y] of way) e(x, y, upright ? w : w * 1.2, upright ? w * 1.15 : w, col)
    }
    const wave = (x0: number, x1: number, y: number, amp: number) => {
      const pts: number[][] = []
      for (let x = x0; x < x1; x += 190) pts.push([x, y + Math.sin(x / 210 + r * 1.7) * amp])
      pts.push([x1, y])
      return pts
    }
    lane(wave(216, far - 70, 457, 9), 52)
    lane(wave(228, far - 80, 233, 7), 38)
    for (let a = 313; a < far - 100; a += 480) {
      const cx = a + 49
      lane([[cx, 240], [cx + 9, 320], [cx - 7, 400], [cx, 452]], 44, true)
    }
    lane([[far - 121, 240], [far - 112, 330], [far - 128, 410], [far - 121, 452]], 44, true)
    lane(wave(150, far - 30, 550, 5), 26)
    for (let i = 0; i < W / 4; i++) {
      const x = 154 + random() * (far - 190),
        y = 418 + random() * 77
      e(x, y, random() * 6 + 1, random() * 2 + 0.8, i % 3 ? '#e5b36c70' : '#fff4cc92')
    }
    // Pier at the bottom with the title boat (village) or a plain one.
    const pierX = r === 0 ? 445 : 300
    for (let j = 0; j < 14; j++) b(pierX + j * 12, 571, 12, 111, 2, j % 2 ? '#cd8849' : '#db9950', '#ae6d3e', 1)
    for (const a of [pierX + 2, pierX + 158])
      for (const y of [582, 666]) {
        b(a - 6, y - 11, 12, 23, 2, wood, ink)
        e(a, y - 11, 7, 4, honey, ink)
      }
    // Tree line along the top.
    const n = Math.floor((W - 120) / 51)
    for (let j = 0; j < n; j++) {
      const x = 88 + j * 51
      if (r === 2 || r === 7) pine(x, 84 + random() * 28, 0.8 + random() * 0.5, j % 5 === 2 ? pal.blossom : pal.trees)
      else if (r === 5) {
        if (j % 3 === 0) tree(x, 90 + random() * 20, 0.7 + random() * 0.4, pal.trees)
        else if (j % 3 === 1) rock(x, 110 + random() * 20, 0.9 + random() * 0.7)
      }
      else if (r === 3) {
        if (j % 4 === 0) townhouse(x + 60, 150, 0.78, j % 8 ? '#f0c9a0' : '#e6d4b4', j % 8 ? '#8b4a3b' : '#5f6f8b')
        if (j % 4 === 2) tree(x, 90 + random() * 20, 0.8, pal.trees)
      } else tree(x, 80 + random() * 33, 0.75 + random() * 0.65, j % 7 === 1 ? pal.blossom : pal.trees, j % 7 === 1 && r === 0)
    }
    for (let x = 163; x < far - 100; x += 480) fence(x, 109, 5)
    for (let j = 0; j < 4; j++) {
      const x = 360 + j * 480
      if (x > far - 100) break
      if (r === 3) continue
      if (j === 3) cottage(x, 205, 1.02, r === 2 ? '#7a8fb0' : r === 4 ? '#5b3a6b' : '#cd5436', r === 4 ? '#d8c6a8' : '#fff1c0')
      else {
        fence(x - 182, 122, 13)
        tree(x - 212, 123, 0.89, pal.trees)
      }
    }
    for (let j = 0; j < 7; j++) {
      tree(102 + random() * 20, 160 + j * 64, 0.85 + random() * 0.32, j % 4 === 2 ? pal.blossom : pal.trees)
      tree(right - 60, 160 + j * 60, 0.83, pal.trees)
    }
    for (let x = 164; x < far; x += 486) fence(x, 590, 3)
    for (let i = 0; i < W / 30; i++) {
      const x = 143 + random() * (far - 200),
        k = 0.7 + random() * 0.5
      if (Math.abs(x - pierX - 80) < 200) continue
      if (i % 3 === 0) tree(x, 575 + random() * 40, k, i % 6 ? pal.trees : pal.blossom)
      else if (r === 1 && i % 3 === 1) rock(x, 600 + random() * 30, 0.8 + random() * 0.6)
      else if (r !== 4) daisy(x, 540 + random() * 63, 5 + random() * 4, i % 3 ? white : '#ffac65')
    }
    if (r === 3) for (let x = 200; x < far - 120; x += 240) bunting(x, 150, 6)
    if (r === 5) {
      // Lighthouse at the far end and sailboats out on the water.
      b(far - 40, 60, 36, 130, [10, 10, 4, 4], '#fff4dc', ink, 3)
      for (let j = 0; j < 3; j++) b(far - 40, 70 + j * 36, 36, 14, 0, '#e35a4a')
      b(far - 48, 48, 52, 18, 6, '#4a4d49', ink, 2.5)
      e(far - 22, 56, 10, 7, '#ffe27a', ink, 2)
      for (const [x, y, k] of [
        [W * 0.25, -150, 0.9],
        [W * 0.55, -210, 0.7],
        [W * 0.8, -120, 1],
      ])
        at(x, y, k, () => {
          poly('#b86339', ink, 3, -50, -8, 46, -8, 36, 10, -40, 10)
          line('#5a3a2a', 3, 2, -8, 2, -82)
          poly('#fff6e0', ink, 2.5, 5, -78, 42, -14, 5, -14)
          poly('#ffd27a', ink, 2.5, -1, -70, -34, -14, -1, -14)
        })
    }
    if (r === 6) {
      for (let x = 230; x < far - 120; x += 310) {
        e(x, 130, 34, 26, '#e3c25a', '#b8891f', 2)
        e(x - 8, 118, 20, 14, '#f0d873')
        for (let j = 0; j < 4; j++) line('#b8891f', 1.5, x - 24 + j * 14, 150, x - 18 + j * 14, 112)
      }
      for (let x = 150; x < far - 120; x += 240) bunting(x, 160, 5, ['#fff1d0', '#ffd166', '#e35a4a', '#9be28a'])
    }
    if (r === 7) {
      for (let x = 100; x < far; x += 170) e(x + (x % 3) * 20, 120 + (x % 5) * 30, 90, 22, '#ffffff33')
      for (let x = 330; x < far - 100; x += 500) {
        b(x - 30, 90, 60, 50, 6, '#8a5a3a', ink, 2.5)
        poly('#4a3a2a', ink, 2.5, x - 44, 92, x, 64, x + 44, 92)
        b(x - 36, 134, 72, 8, 3, '#6a4a3a', ink, 2)
      }
    }
    if (r === 4) {
      for (let x = 150; x < far - 120; x += 210) bunting(x, 160, 5, ['#ff8a6b', '#ffd166', '#ff7fa8', '#9be28a'])
      for (let x = 190; x < far; x += 105) {
        e(x, 125, 60, 42, '#ffb34722')
        lantern(x, 125, 1.1, x % 2 ? '#ff6b4a' : '#ffa33a')
      }
    }
    if (r === 2) {
      for (let x = 120; x < far; x += 90) {
        b(x, 560, 70, 12, 3, '#c98a56', '#8a5a36', 1.5)
        line('#e8b07a', 2, x + 6, 566, x + 64, 566)
      }
      for (let x = 160; x < far; x += 270) {
        line('#8a5a36', 3, x, 560, x, 520)
        lantern(x, 505, 0.7, '#ffb347')
      }
    }
    // Clouds over the water beyond the east end, and the open land of every other scene (1.14.0).
    if (r !== 0) {
      for (let j = 0; j < 8; j++) e(right + 120 + random() * 160, 90 + j * 90, 70, 26, '#ffffff33')
      wilds(r, random, far, right, pal, open)
    }
    if (r === 0) estate(random, right, pal, open)
  })
}
// A smooth curve through control points (Catmull-Rom), sampled densely for stamping paths and streams.
function smooth(pts: number[][]) {
  const out: number[][] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)],
      p1 = pts[i],
      p2 = pts[i + 1],
      p3 = pts[Math.min(pts.length - 1, i + 2)]
    for (let t = 0; t < 1; t += 0.04) {
      const t2 = t * t,
        t3 = t2 * t
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ])
    }
  }
  if (pts.length) out.push(pts[pts.length - 1])
  return out
}
// Landmarks of the open land (1.14.0).
function pavilion(x: number, y: number, k = 1, roof = '#c9533a', pillar = '#b8763a') {
  at(x, y, k, () => {
    e(0, 4, 96, 16, '#56763844')
    b(-74, -14, 148, 16, 3, '#d8c8a8', ink, 2)
    for (const a of [-60, -22, 22, 60]) b(a - 5, -92, 10, 80, 2, pillar, ink, 1.6)
    b(-66, -40, 132, 6, 2, pillar, ink, 1.2)
    poly(roof, ink, 3, -92, -90, 0, -140, 92, -90)
    poly(roof, ink, 2.5, -100, -90, 100, -90, 86, -78, -86, -78)
    line('#ffffff44', 3, -60, -100, 0, -132)
    e(0, -144, 6, 6, '#e8b84a', ink, 1.5)
  })
}
function windmill(x: number, y: number, k = 1, blades = true) {
  at(x, y, k, () => {
    e(0, 4, 66, 13, '#56763844')
    poly('#f4ead2', ink, 2.5, -36, 0, 36, 0, 22, -124, -22, -124)
    poly('#c9533a', ink, 2.5, -30, -122, 30, -122, 0, -156)
    b(-10, -34, 20, 34, [10, 10, 0, 0], '#8a5a3a', ink, 2)
    b(-8, -84, 16, 18, 3, '#bfe0f0', ink, 1.6)
    for (let j = 0; j < (blades ? 4 : 0); j++) {
      const a = j * (Math.PI / 2) + 0.5
      at(0, -128, 1, () => {
        line(ink, 4, 0, 0, 96, 0)
        b(20, -12, 72, 12, 2, '#fff8e8', ink, 1.5)
        for (let q = 30; q < 90; q += 14) line('#c8b898', 1.2, q, -12, q, 0)
      }, a)
    }
    e(0, -128, 7, 7, ink)
  })
}
function hay(x: number, y: number, k = 1) {
  at(x, y, k, () => {
    e(0, 6, 40, 9, '#56763844')
    e(0, -18, 38, 26, '#e8c86a', '#a8822a', 2)
    for (const rr of [8, 16, 24]) e(-10, -18, rr * 0.6, rr * 0.55, '', '#c8a24a', 1.4)
    for (let j = 0; j < 8; j++) line('#f6dc8a', 1.5, -30 + j * 8, -40 + (j % 3) * 4, -26 + j * 8, -34 + (j % 3) * 4)
  })
}
function willow(x: number, y: number, k = 1) {
  at(x, y, k, () => {
    e(4, 3, 40, 10, '#39694040')
    b(-6, -50, 12, 52, 5, '#8a6a4a', ink, 1.6)
    e(0, -66, 46, 30, '#7fb860', '#5a8a44', 2)
    for (let a = -40; a <= 40; a += 8) line(a % 16 ? '#9acb6a' : '#6fa84e', 3, a, -60, a + Math.sin(a) * 4, -18 - Math.abs(a) * 0.3)
  })
}
function bamboo(x: number, y: number, h = 160) {
  for (const [dx, k] of [
    [0, 1],
    [14, 0.86],
    [-12, 0.92],
  ]) {
    const top = y - h * k
    line('#4f8f3e', 7, x + dx, y, x + dx + 4, top)
    line('#8cc86a', 2.5, x + dx - 1.5, y, x + dx + 2.5, top)
    for (let yy = y - 24; yy > top; yy -= 26) line('#3a6a2e', 2, x + dx - 4, yy, x + dx + 5, yy)
    for (let j = 0; j < 3; j++) leaf(x + dx + (j % 2 ? 10 : -10), top + 14 + j * 22, j % 2 ? 0.7 : -0.7, 1.1, '#5fae4a')
  }
}
function umbrella(x: number, y: number, k = 1, col = '#ff7a6a') {
  at(x, y, k, () => {
    e(0, 4, 50, 10, '#a8864a44')
    line('#8a6a4a', 4, 0, 0, -6, -84)
    poly(col, ink, 2.5, -70, -70, -6, -110, 58, -78)
    for (const a of [-40, -10, 22]) line('#ffffffaa', 3, -6, -110, a, -76)
    poly('#4fa8e0', ink, 2, -44, 0, 28, -6, 40, 14, -32, 20)
  })
}
function sandcastle(x: number, y: number, k = 1) {
  at(x, y, k, () => {
    e(0, 4, 56, 12, '#a8864a44')
    b(-44, -30, 88, 32, 3, '#e8c88a', '#b8965a', 2)
    for (const a of [-44, 26]) {
      b(a, -60, 18, 32, 2, '#e8c88a', '#b8965a', 2)
      for (let q = 0; q < 3; q++) b(a + q * 6, -66, 4, 7, 1, '#e8c88a', '#b8965a', 1)
    }
    b(-10, -16, 20, 18, [10, 10, 0, 0], '#c8a26a', '#b8965a', 1.5)
    line(ink, 1.5, 0, -60, 0, -82)
    poly('#e35a4a', '', 0, 0, -82, 16, -76, 0, -70)
  })
}
function moongate(x: number, y: number) {
  b(x - 120, y - 130, 240, 136, 6, '#efe4cc', '#a89a7a', 2.5)
  e(x, y - 50, 62, 70, '#8fbf6a')
  e(x, y - 50, 62, 70, '', '#a89a7a', 3)
  b(x - 128, y - 138, 256, 14, 4, '#5a4a6a', ink, 2)
  for (const a of [-100, 100]) lantern(x + a, y - 96, 0.8, '#ff6b4a')
}
// The open land east of each working core (1.14.0): a winding path through it, a landmark the player
// walks around, flowers, rocks and trees. Pixel coordinates: tile x × 60, tile y × 43.
function wilds(r: number, random: () => number, far: number, right: number, pal: Palette, open: string[] = []) {
  const end = right - 70,
    E = far + 58
  const sandy = r === 5
  const way = (pts: number[][], half = 26) => {
    for (const [w, col] of [
      [half + 4, sandy ? '#e8d4a0' : pal.sand[0]],
      [half, sandy ? '#f4e2b4' : pal.sand[1]],
      [half - 4, sandy ? '#fff0c8' : pal.sand[2]],
    ] as [number, string][])
      for (const [x, y] of smooth(pts)) e(x, y, w * 1.2, w, col)
  }
  const flowers = (x0: number, x1: number, y0: number, y1: number, n: number, cols: string[]) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + random() * (x1 - x0),
        y = y0 + random() * (y1 - y0)
      if (i % 4 === 0) e(x, y, 5 + random() * 3, 2.4, pal.tuft[i % 2])
      else if (r === 4) e(x, y, 2.5, 2.5, cols[i % cols.length])
      else petal(x, y, 3 + random() * 3, cols[i % cols.length])
    }
  }
  // A stream (hill) or canal (town) runs north to south; the path crosses it on a bridge.
  const river = (x: number, stone: boolean) => {
    const pts = smooth([
      [x - 10, 60],
      [x + 14, 200],
      [x - 6, 380],
      [x + 10, 560],
      [x, 690],
    ])
    for (const [w, col] of [
      [34, stone ? '#b8b0a0' : pal.edge],
      [26, pal.water],
      [12, '#bdeee6'],
    ] as [number, string][])
      for (const [px, py] of pts) e(px, py, w, w * 0.8, col)
    for (let i = 0; i < 10; i++) {
      const [px, py] = pts[Math.floor(random() * pts.length)]
      if (py > 320 && py < 470) continue
      rock(px + (i % 2 ? 34 : -34), py, 0.45 + random() * 0.3)
    }
    // The bridge over the gap in the posts (rows 7.7–10.5, y 330–452).
    if (stone) {
      b(x - 70, 340, 140, 110, 14, '#cfc6b4', ink, 2.5)
      for (let j = 0; j < 5; j++) line('#a89e8c', 1.5, x - 64, 356 + j * 20, x + 64, 356 + j * 20)
      for (const d of [334, 446]) b(x - 74, d, 148, 10, 4, '#b8ae9a', ink, 1.6)
    } else {
      for (let j = 0; j < 8; j++) b(x - 64 + j * 16, 348, 15, 100, 2, j % 2 ? '#cd8849' : '#db9950', '#ae6d3e', 1)
      for (const d of [338, 446]) b(x - 70, d, 140, 7, 3, '#b8763a', ink, 1.5)
    }
  }
  if (r === 1) {
    e(E + 700, 400, 560, 200, '#c8dc7a55')
    // 1.15.0: the pottery studio's yards on both banks of the stream, packed earth on the west (clay
    // pit, wheel) and flagstones on the east (kiln, counter), with pots drying on reed mats.
    if (open.includes('h.pot')) {
      b(46.6 * X, 160, 7.8 * X, 400, 40, '#c8a07a')
      b(46.6 * X + 8, 168, 7.8 * X - 16, 384, 36, '#d8b48a')
      for (let j = 0; j < 40; j++) e(46.8 * X + random() * 7.4 * X, 180 + random() * 360, 6, 3, '#c09068')
      b(55.8 * X, 160, 9.6 * X, 400, 40, '#c8bca8')
      b(55.8 * X + 8, 168, 9.6 * X - 16, 384, 36, '#dcd2c0')
      for (let x = 55.8 * X + 40; x < 65.4 * X; x += 48) line('#c4b8a2', 1.5, x, 176, x, 552)
      for (let y = 200; y < 560; y += 44) line('#c4b8a2', 1.5, 55.8 * X + 16, y, 65.4 * X - 16, y)
      for (const [x, y] of [[47.6 * X, 548], [64.6 * X, 200]] as [number, number][]) {
        b(x - 50, y - 14, 100, 22, 4, '#d8c07a', '#a8904a', 2)
        for (let k = 0; k < 4; k++) at(x - 36 + k * 24, y - 10, 1.1, () => item(k % 2 ? 55 : 53))
      }
      for (let k = 0; k < 3; k++) at(54.0 * X - 8 + k * 10, 552 - k * 14, 1.3, () => item(55))
    }
    way([[far - 60, 457], [E + 260, 420], [E + 540, 400], [E + 760, 430], [E + 1060, 520], [E + 1260, 470], [end, 440]])
    river(55 * X, false)
    // A little waterfall where the stream comes down from the rocks at the top.
    for (let j = 0; j < 4; j++) rock(55 * X - 50 + j * 34, 110 + (j % 2) * 16, 0.9)
    for (let j = 0; j < 6; j++) line('#ffffffcc', 3, 55 * X - 20 + j * 8, 120, 55 * X - 22 + j * 8, 190)
    for (let j = 0; j < 30; j++) sprig(E + 640 + random() * 640, 300 + random() * 300, j % 2 ? '#5fb56a' : '#7cc77a', 0.9)
    for (let j = 0; j < 4; j++) rock(66 * X - 50 + j * 30, 236 - (j % 2) * 24, 1 + (j % 2) * 0.4)
    tree(64 * X + 60, 520, 0.9, pal.trees)
    b(64 * X - 36, 540, 72, 12, 4, '#b8763a', ink, 2)
    for (const a of [-30, 22]) b(64 * X + a, 550, 8, 18, 2, '#8a5a3a', ink, 1.2)
    flowers(E + 80, end, 250, 640, 220, [white, '#ffd166', '#b8a0ff'])
  } else if (r === 2) {
    way([[far - 60, 457], [E + 120, 400], [54 * X, 330], [E + 560, 410], [E + 900, 420], [E + 1200, 410], [end, 430]])
    // The lake, with a boardwalk from the north shore.
    e(61.3 * X, 506, 300, 70, pal.edge)
    e(61.3 * X, 506, 288, 62, pal.water, '#4aa8a0', 3)
    e(61.3 * X - 60, 494, 150, 26, '#8fdcd0')
    for (let j = 0; j < 6; j++) b(61.3 * X - 40, 438 + j * 12, 80, 11, 2, j % 2 ? '#cd8849' : '#db9950', '#ae6d3e', 1)
    for (const [x, y, k] of [
      [61.3 * X - 200, 520, 1],
      [61.3 * X + 160, 530, 0.8],
      [61.3 * X + 60, 486, 0.7],
    ])
      lilypad(x, y, k)
    pavilion(54 * X, 236, 0.85, '#7a8fb0', '#a8b0c0')
    for (let j = 0; j < 9; j++) pine(E + 1000 + (j % 5) * 100 + random() * 30, 150 + Math.floor(j / 5) * 80 + random() * 20, 0.9 + random() * 0.4)
    flowers(E + 80, end, 300, 640, 160, [white, '#ffd6e0', '#c6b0ff'])
  } else if (r === 3) {
    e(E + 760, 420, 680, 200, '#cfe4a066')
    way([[far - 60, 457], [E + 160, 430], [61 * X, 400], [E + 600, 420], [E + 900, 480], [E + 1200, 430], [end, 440]], 28)
    river(61 * X, true)
    // Round flower beds, willows, lamp posts and the bandstand.
    for (const [x, y] of [
      [E + 560, 560],
      [E + 820, 300],
      [E + 1240, 580],
    ]) {
      e(x, y, 56, 26, '#a8784a', ink, 2)
      for (let j = 0; j < 14; j++) petal(x - 40 + random() * 80, y - 12 + random() * 20, 5, ['#ff7a8a', '#ffd166', '#ffffff', '#b8a0ff'][j % 4])
    }
    for (const x of [E + 380, E + 1040, E + 1420]) willow(x, 600, 0.9)
    for (const x of [E + 460, E + 980, E + 1340]) {
      line('#4a4d49', 4, x, 410, x, 340)
      lantern(x, 334, 0.6, '#ffe27a')
    }
    pavilion(71 * X, 236, 0.85, '#5f8a6a', '#e8e0d0')
    for (let x = E + 200; x < end; x += 260) bunting(x, 150, 4)
    b(68 * X - 36, 540, 72, 12, 4, '#b8763a', ink, 2)
    flowers(E + 80, end, 250, 640, 140, [white, '#ffd166', '#ff9fb0'])
  } else if (r === 4) {
    // 1.15.0: the dumpling house courtyard behind the moon gate (x 42–59), the lantern pond and the
    // pavilion further east. The courtyard is paved once the shop is open.
    if (open.includes('n.dump')) {
      b(42 * X, 150, 17.6 * X, 420, 40, '#d8c8b0')
      b(42 * X + 8, 158, 17.6 * X - 16, 404, 36, '#e8dcc8')
      for (let x = 42 * X + 40; x < 59.4 * X; x += 46) line('#cfc0a8', 1.5, x, 170, x, 552)
      for (let y = 190; y < 560; y += 40) line('#cfc0a8', 1.5, 42 * X + 20, y, 59.4 * X - 20, y)
      for (let k = 0; k < 2; k++) {
        const y = 140 + k * 190
        line('#6a3a2a', 2, 42.4 * X, y, 59.2 * X, y + 10)
        for (let x = 42.8 * X; x < 59 * X; x += 70) lantern(x, y + 12 + ((x / 70) % 2) * 4, 0.55, (x / 70) % 2 ? '#ff6b4a' : '#ffa33a')
      }
    }
    way([[far - 60, 457], [43 * X, 318], [E + 500, 420], [E + 900, 410], [E + 1200, 380], [end, 440]])
    moongate(43 * X, 300)
    const pond = 60.9 * X
    e(pond, 506, 150, 62, '#2a3a5a')
    e(pond, 506, 140, 54, '#1f4a6a', '#2a6a8a', 3)
    for (let j = 0; j < 7; j++) {
      const x = pond - 110 + random() * 220,
        y = 480 + random() * 50
      e(x, y, 16, 10, '#ffb34733')
      lantern(x, y, 0.45, j % 2 ? '#ff6b4a' : '#ffa33a')
    }
    pavilion(62.6 * X, 236, 0.85, '#8a2a3a', '#c8584a')
    for (let x = E + 160; x < end; x += 150) {
      if (x > 46 * X && x < 59.5 * X) continue
      e(x, 300, 46, 32, '#ffb34722')
      lantern(x, 300, 0.9, x % 300 ? '#ff6b4a' : '#ffa33a')
    }
    flowers(E + 80, end, 250, 640, 160, ['#ffe9a0', '#ffb3c6', '#c6e0ff'])
  } else if (r === 5) {
    // A sandy beach on the shore side, beach grass above it.
    b(E - 20, 360, end - E + 40, 300, 60, '#f0dca8')
    b(E, 380, end - E, 270, 50, '#f8e8c0')
    for (let i = 0; i < 120; i++) e(E + random() * (end - E), 400 + random() * 240, 3, 1.6, i % 3 ? '#e2cfa0' : '#fff4d8')
    way([[far - 60, 457], [E + 300, 430], [E + 700, 450], [E + 1100, 430], [end, 440]], 22)
    for (const [x, y] of [
      [E + 520, 600],
      [E + 980, 590],
      [E + 1300, 610],
    ]) {
      e(x, y, 40, 16, '#6fc4d0', '#4a9aaa', 2)
      for (let j = 0; j < 3; j++) rock(x - 30 + j * 30, y - 10 + (j % 2) * 18, 0.4)
    }
    umbrella(55 * X, 560, 0.9)
    sandcastle(62 * X, 540, 0.9)
    for (let j = 0; j < 5; j++) rock(68 * X - 60 + j * 30, 236 - (j % 2) * 24, 0.9 + (j % 2) * 0.5)
    for (let j = 0; j < 60; j++) {
      const x = E + random() * (end - E),
        y = 340 + random() * 30
      line('#9ab86a', 2, x, y, x + 4, y - 18 - random() * 10)
      line('#b8d07a', 1.6, x + 5, y, x + 11, y - 14 - random() * 8)
    }
  } else if (r === 6) {
    // 1.17.0: the noodle house: a floury kitchen yard west of the second windmill and a plank dining
    // deck east of it under strings of blue and white flags.
    const noodle = open.includes('w.noodle')
    if (noodle) {
      b(46.8 * X, 160, 11 * X, 400, 40, '#d8c8a0')
      b(46.8 * X + 8, 168, 11 * X - 16, 384, 36, '#e8dcb8')
      for (let j = 0; j < 50; j++) e(47 * X + random() * 10.6 * X, 180 + random() * 360, 4, 2, '#ffffffaa')
      b(57.8 * X, 300, 13.4 * X, 250, 20, '#b8844a', '#8a5a2a', 3)
      for (let y = 312; y < 545; y += 22) line('#a8743a', 2, 57.8 * X + 10, y, 71.2 * X - 10, y)
      for (let k = 0; k < 2; k++) {
        const y = 290 + k * 0
        line('#6a4a2a', 2, 58 * X, y - 10, 71 * X, y)
        for (let x = 58.4 * X; x < 71 * X; x += 46) poly((x / 46) % 2 ? '#3f6fb0' : white, ink, 1, x - 10, y - 8 + ((x - 58 * X) / (13 * X)) * 10, x + 10, y - 8 + ((x - 58 * X) / (13 * X)) * 10, x, y + 10)
      }
    }
    way([[far - 60, 457], [E + 300, 420], [E + 700, 440], [E + 1000, 470], [E + 1300, 440], [end, 440]])
    // (Its blades turn once the noodle house mills with it: the mill station draws them.)
    windmill(60 * X, 236, 1.1, !noodle)
    hay(70.6 * X, 333, 0.9)
    hay(46.6 * X, 608, 0.8)
    hay(53 * X + 40, 560, 0.7)
    // Sunflower fields in the top corner and along the shore (the top one gives way to the noodle house).
    for (let j = 0; j < 70; j++) {
      const x = E + 840 + (j % 14) * 40 + random() * 10,
        y = j < 42 ? 150 + Math.floor(j / 14) * 46 : 520 + Math.floor((j - 42) / 14) * 46
      if (x > end || (noodle && j < 42)) continue
      line('#4f8f3e', 3, x, y + 30, x, y)
      petal(x, y, 9, '#ffcf2a', 12)
      e(x, y, 4, 4, '#6a4a2a')
    }
    flowers(E + 80, E + 800, 260, 640, 100, ['#ffd166', white, '#ffae6d'])
  } else if (r === 7) {
    e(58 * X, 280, 200, 70, '#9ac86a')
    e(58 * X, 270, 170, 54, '#b4d87a')
    way([[far - 60, 457], [E + 220, 420], [58 * X, 330], [E + 700, 420], [E + 1000, 450], [end, 440]])
    pavilion(58 * X, 236, 0.85, '#4a5a3a', '#8a6a4a')
    for (let x = E + 900; x < end; x += 70) bamboo(x + random() * 20, 250 + (x % 140 ? 0 : 30), 150 + random() * 40)
    for (let k = 0; k < 2; k++) for (let x = E + 120; x < E + 760; x += 46) e(x + (k % 2) * 23, 560 + k * 40, 15, 8, '#4f9a4a', '#2f6a3a', 1.2)
    for (let x = E; x < end; x += 220) e(x + 40, 140 + (x % 3) * 30, 120, 22, '#ffffff33')
    flowers(E + 80, end, 300, 520, 100, [white, '#ffd6e0', '#c8e0a0'])
  }
  // Trees and flowers along the shore of the open land.
  for (let i = 0; i < 26; i++) {
    const x = E + 60 + random() * (end - E - 60),
      k = 0.7 + random() * 0.4
    if (r === 5) {
      if (i % 4 === 0) rock(x, 640 + random() * 20, 0.6)
      continue
    }
    if (i % 4 === 0) tree(x, 600 + random() * 20, k, i % 8 ? pal.trees : pal.blossom)
    else if (r !== 4) daisy(x, 560 + random() * 60, 5 + random() * 3, i % 3 ? white : '#ffac65')
  }
}
// The estate (1.12.0), east of the village, painted for the parcels that are bought (1.13.0): a flowing
// flower meadow and the dock from the start; the barn, pond and pasture; the sheep pen; the orchard
// with its picnic blanket. A parcel not yet bought is overgrown behind a rail fence. Pixel coordinates:
// tile x × 60, tile y × 43.
function estate(random: () => number, right: number, pal: Palette, open: string[]) {
  const far = right - 60
  const l1 = open.includes('v.l1'),
    l2 = open.includes('v.l2'),
    l3 = open.includes('v.l3')
  const fences = [2334, 3216, 3936]
  const reach = !l1 ? fences[0] : !l2 ? fences[1] : !l3 ? fences[2] : far - 80
  // Meadow: soft overlapping blobs of lighter grass under the patches (tiles 28–36, rows 9.9–14.6).
  const meadow = (cx: number, cy: number, k: number) => {
    for (const [x, y, rx, ry] of [
      [0, 0, 250, 84],
      [-120, 30, 150, 56],
      [110, -30, 160, 58],
      [-10, 55, 200, 46],
      [170, 30, 110, 52],
    ])
      e(cx + x * k, cy + y * k, rx * k, ry * k, pal.grass[2])
    for (let i = 0; i < 140 * k; i++) {
      const a = random() * Math.PI * 2,
        d = 0.75 + random() * 0.45
      const x = cx + Math.cos(a) * 270 * k * d,
        y = cy + Math.sin(a) * 92 * k * d
      if (i % 3) e(x, y, 4 + random() * 3, 2 + random() * 1.5, i % 2 ? pal.tuft[0] : pal.tuft[1])
      else petal(x, y, 3 + random() * 3, i % 9 === 0 ? '#ff9fb0' : i % 4 ? white : '#ffae6d')
    }
  }
  meadow(1905, 505, 1)
  // Overgrown land behind a fence: long grass, brambles and stones.
  const wild = (x0: number, x1: number) => {
    e((x0 + x1) / 2, 420, (x1 - x0) / 2, 210, '#7fa84a66')
    for (let i = 0; i < (x1 - x0) / 5; i++) {
      const x = x0 + 30 + random() * (x1 - x0 - 60),
        y = 240 + random() * 380
      if (i % 9 === 0) {
        e(x, y, 22 + random() * 14, 14 + random() * 8, '#5f8f3e', '#3f6a2e', 1.6)
        for (let j = 0; j < 3; j++) e(x - 10 + j * 10, y - 6, 3, 3, '#b0405a')
      } else if (i % 23 === 0) rock(x, y, 0.5 + random() * 0.5)
      else for (let j = -1; j <= 1; j++) line(j ? '#6f9a3e' : '#8ab84e', 2.2, x + j * 4, y + 6, x + j * 6 + random() * 4, y - 14 - random() * 10)
    }
  }
  // A rail fence running down the map, where a parcel ends.
  const railFence = (x: number) => {
    for (const d of [-4, 4]) b(x + d - 2, 240, 4, 410, 2, '#e8b870', '#9b683e', 1.2)
    for (let y = 240; y <= 650; y += 34) b(x - 6, y - 6, 12, 26, 3, '#ffdb94', '#a16d40', 1.6)
  }
  if (!l1) wild(fences[0], far)
  else if (!l2) wild(fences[1], far)
  else if (!l3) wild(fences[2], far)
  for (const [k, x] of fences.entries()) if (!open.includes('v.l' + (k + 1))) {
    railFence(x)
    break
  }
  // Winding path from the end of the village lane eastwards, as far as the land that is bought, with a
  // branch down to the passenger dock and one up to the barn door: smooth through the control points,
  // stamped as three widths of packed sand.
  const main = smooth(
    [
      [1640, 457],
      [1880, 405],
      [2150, 398],
      [2400, 412],
      [2660, 408],
      [2920, 425],
      [3120, 470],
      [3320, 490],
      [3520, 470],
      [3720, 445],
      [3980, 452],
      [4220, 446],
      [far - 80, 440],
    ].filter((pt) => pt[0] <= reach + 40),
  )
  const dock = smooth([
    [2190, 404],
    [2250, 470],
    [2236, 560],
    [2244, 625],
  ])
  const toBarn = smooth([
    [2600, 410],
    [2580, 340],
    [2560, 290],
    [2556, 250],
  ])
  for (const [w, col] of [
    [34, pal.sand[0]],
    [28, pal.sand[1]],
    [21, pal.sand[2]],
  ] as [number, string][])
    for (const pts of [main, dock, ...(l1 ? [toBarn] : [])]) for (const [x, y] of pts) e(x, y, w, w * 0.62, col)
  for (let i = 0; i < 90; i++) {
    const [x, y] = main[Math.floor(random() * main.length)]
    e(x + (random() - 0.5) * 30, y + (random() - 0.5) * 18, random() * 5 + 1, random() * 2 + 0.8, i % 3 ? '#e5b36c70' : '#fff4cc92')
  }
  const rails = (x0: number, x1: number, y: number) => {
    for (const a of [x0, x1 - 10]) for (let k = 0; k < 4; k++) b(a, 262 + k * 32, 10, 28, 3, '#ffdb94', '#a16d40', 1.6)
    fence(x0, y, Math.floor((x1 - x0) / 27))
  }
  const grassy = (x0: number, x1: number) => {
    for (let i = 0; i < (x1 - x0) / 26; i++) {
      const x = x0 + random() * (x1 - x0),
        y = 270 + random() * 100
      if (i % 4) e(x, y, 4 + random() * 3, 2 + random() * 1.2, pal.tuft[i % 2 ? 0 : 1])
      else petal(x, y, 3 + random() * 2, i % 8 ? white : '#ffd166')
    }
  }
  if (l1) {
    // Pond (tiles 42.5–49, rows 10.9–12.5): a rim of reeds and stones, water with a lighter sheen.
    e(2748, 506, 222, 64, pal.edge)
    e(2748, 506, 210, 56, pal.water, '#4aa8a0', 3)
    e(2714, 494, 116, 26, '#8fdcd0')
    e(2784, 520, 58, 12, '#ffffff55')
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * 0.2 + (i / 9) * Math.PI * 1.9,
        x = 2748 + Math.cos(a) * 208,
        y = 506 + Math.sin(a) * 56
      if (i % 3 === 0) rock(x, y + 6, 0.5 + random() * 0.3)
      else for (let k = -1; k <= 1; k++) line('#5f9a4a', 2.5, x + k * 5, y + 8, x + k * 7, y - 22 - random() * 10)
    }
    lilypad(2646, 500)
    lilypad(2806, 526, 0.8)
    lilypad(2876, 486, 0.7)
    petal(2652, 492, 7, '#ffd6e0')
    // Cow pasture (tiles 40.1–52.6, rows 6.1–8.9) and the barn.
    rails(2406, 3156, 383)
    grassy(2420, 3140)
    barn(2556, 236, 1.05)
  }
  if (l2) {
    rails(3288, 3876, 383)
    grassy(3300, 3860)
  }
  if (l3) {
    // Orchard (tiles 66–77): apple trees in two rows, fallen apples, more meadow, the picnic blanket.
    meadow(4150, 575, 0.55)
    for (const [x, y, k] of [
      [4080, 236, 1.05],
      [4260, 236, 1.05],
      [4440, 236, 1.05],
      [4170, 150, 0.8],
      [4350, 150, 0.8],
      [4530, 150, 0.8],
    ])
      appleTree(x, y, k)
    for (let i = 0; i < 8; i++) e(4040 + random() * 480, 246 + random() * 30, 4, 4, '#e8463a', '#9c2a22', 1)
    at(4404, 540, 1, blanket)
  }
  // Flowers and a few trees along the estate's shore (not on the dock path), and the dock-side fences.
  for (let i = 0; i < 70; i++) {
    const x = 1760 + random() * (far - 1900),
      k = 0.7 + random() * 0.5
    if (Math.abs(x - 2244) < 110 || x > reach + 20) continue
    if (i % 7 === 0) tree(x, 575 + random() * 30, k, i % 14 ? pal.trees : pal.blossom)
    else daisy(x, 540 + random() * 63, 5 + random() * 4, i % 3 ? white : '#ffac65')
  }
  fence(far - 36, 340, 2)
  fence(far - 36, 525, 2)
  for (let j = 0; j < 8; j++) e(right + 120 + random() * 160, 90 + j * 90, 70, 26, '#ffffff33')
}
function counter(top: string, base: string) {
  e(2, -8, 80, 15, '#71582b38')
  for (const x of [-59, 52]) b(x, -32, 10, 26, 2, wood, ink)
  b(-62, -58, 124, 42, 5, base, ink, 3)
  for (let i = -2; i <= 2; i++) line('#663a282c', 2, i * 20, -39, i * 20, -19)
  b(-66, -27, 132, 8, 2, '#c07d41', ink)
  b(-70, -56, 140, 15, 4, wood, ink, 2.5)
  b(-70, -66, 140, 19, 5, top, ink, 2.5)
  line('#fff4b9', 2, -66, -51, 66, -51)
}
function canopy(col: string) {
  for (const a of [-60, 56]) b(a, -122, 6, 79, 1, honey, ink)
  poly(white, ink, 3, -73, -94, -59, -123, 59, -123, 73, -94)
  for (let j = 0; j < 9; j++) {
    const x = -72 + j * 16,
      f = j % 2 ? white : col
    if (j % 2 === 0) poly(f, '', 0, x, -94, x * 0.81, -122, (x + 16) * 0.81, -122, x + 16, -94)
    b(x, -97, 16, 14, 6, f, ink, 1.4)
  }
  line(ink, 2, -72, -97, 72, -97)
}
function bedFrame(fill: string) {
  b(-72, -77, 144, 58, 14, fill, '#935237', 3)
  b(-75, -37, 150, 19, 4, '#bb6c35', ink, 2)
  for (const a of [-72, -37, 0, 37, 72]) b(a - 6, -44, 12, 30, 3, '#eead62', '#855235')
  b(-78, -43, 156, 9, 3, '#ffd487', '#92532c')
}
function sign(text: string, price: string, iconFn: () => void, size = 18) {
  e(0, -38, 100, 32, '#92aa4c65')
  for (const a of [-1, 1]) {
    b(79 * a - 5, -50, 10, 40, 3, wood, ink)
    b(58 * a - 4, -71, 9, 30, 2, honey, ink)
    line(ink, 3, 79 * a, -44, 68 * a, -42, 59 * a, -62)
    daisy(82 * a, -41, 8)
  }
  b(-6, -103, 12, 92, 2, wood, ink)
  b(-64, -95, 128, 65, 10, wood, ink, 3)
  b(-63, -99, 126, 63, 9, '#ffe6af', ink, 2.5)
  b(-60, -72, 120, 32, 6, '#ffefc9')
  label(text, 0, -84, size)
  coin(-20, -56, 0.73)
  label(price, 13, -55, 18, ink)
  at(-48, -99, 1, iconFn)
}
// Decorations drawn once they are bought.
export function decoration(look: string) {
  switch (look) {
    case 'pots':
      for (const [a, d, k] of [
        [-44, -10, 1.1],
        [0, -4, 1.3],
        [44, -12, 1],
      ]) {
        at(a, d, k, () => {
          poly('#d27a4a', ink, 2, -18, -18, 18, -18, 13, 8, -13, 8)
          b(-20, -24, 40, 8, 3, '#e8955e', ink, 2)
          daisy(-6, -38, 9, '#ff9b7a')
          daisy(8, -42, 9)
          sprig(0, -30, '#5fa86a', 0.8)
        })
      }
      break
    case 'bench':
      e(0, -2, 60, 10, '#5a3a2a33')
      for (const a of [-44, 40]) b(a, -40, 8, 40, 2, '#8d5a3a', ink)
      b(-56, -46, 112, 12, 4, '#d8945a', ink, 2.5)
      b(-56, -74, 112, 12, 4, '#d8945a', ink, 2.5)
      b(-56, -62, 112, 10, 4, '#c9834e', ink, 2)
      for (const a of [-50, 44]) b(a, -74, 6, 34, 2, '#8d5a3a', ink)
      break
    case 'lantern':
      b(-5, -120, 10, 120, 3, '#6a4a3a', ink, 2)
      b(-16, -128, 32, 10, 4, '#8a5a3a', ink, 2)
      for (const a of [-26, 26]) {
        line('#6a4a3a', 4, a * 0.6, -118, a, -108)
        lantern(a, -90, 0.9, a < 0 ? '#ff6b4a' : '#ffa33a')
      }
      e(0, -2, 22, 7, '#5a3a2a33')
      break
    case 'birdbath':
      b(-10, -50, 20, 50, 3, '#a9b4b0', '#5e6a5c', 2)
      e(0, -56, 46, 14, '#c6d2cf', '#5e6a5c', 2.5)
      e(0, -58, 36, 9, '#7fcde8', '#5e6a5c', 1.5)
      e(-14, -64, 6, 5, '#f2f2f2', ink, 1.3)
      e(-9, -70, 4, 4, '#f2f2f2', ink, 1.3)
      poly('#f5a623', '', 0, -5, -70, 0, -69, -5, -67)
      e(14, -62, 6, 5, '#ffd4a0', ink, 1.3)
      e(0, -2, 22, 7, '#5a3a2a33')
      break
    case 'flags':
      for (const a of [-80, 80]) b(a - 4, -120, 8, 120, 2, '#8a5a3a', ink, 2)
      bunting(-80, -112, 5)
      break
    case 'fountain':
      e(0, -8, 64, 22, '#9fb0b8', '#5e6a5c', 3)
      e(0, -12, 54, 16, '#7fcde8', '#5e6a5c', 1.5)
      b(-9, -70, 18, 60, 4, '#b7c3c6', '#5e6a5c', 2)
      e(0, -72, 26, 8, '#c6d2cf', '#5e6a5c', 2)
      for (const a of [-20, 0, 20]) line('#e5f8ff', 3, 0, -84, a, -60)
      for (const a of [-40, 40]) petal(a, -20, 6, '#ffc6cd')
      break
    case 'lanterntree':
      b(-8, -110, 16, 110, 4, '#7b4f33', ink, 2)
      for (const [a, d, col] of [
        [-50, -100, '#ff6b4a'],
        [50, -96, '#ffa33a'],
        [-30, -140, '#ff7fa8'],
        [32, -142, '#ffd166'],
        [0, -172, '#ff6b4a'],
      ] as [number, number, string][]) {
        line('#7b4f33', 3, 0, d + 30, a, d + 12)
        e(a, d, 30, 22, col + '33')
        lantern(a, d, 1, col)
      }
      e(0, -2, 26, 8, '#1a1a2a55')
      break
  }
}
// Rendered at 218x190, anchored at the station's foot.
export function station(p: Station, state = 0) {
  return canvas(
    218,
    190,
    () => {
      c.translate(109, 171)
      const k = p.kind,
        id = p.id
      if (k === 'scenery') return
      if (k !== 'hire' && k !== 'build' && k !== 'plot' && k !== 'deco') e(0, -20, 81, 18, '#71492728')
      if (k === 'plot') {
        sign(t(p.key), String(p.cost), () => (p.opens === 'v.duck' ? duck(8, -11, 1.06) : petal(0, 0, 12)), [...t(p.key)].length > 5 ? 15 : 18)
        return
      }
      if (k === 'hire' || k === 'build' || (k === 'deco' && !state)) {
        // Flat pads: a wooden sign with a price, standing on a painted circle.
        e(0, -6, 62, 24, k === 'hire' ? '#ffd87a66' : k === 'build' ? '#9fd8ff66' : '#ffc6cd66', k === 'hire' ? '#e9a93a' : k === 'build' ? '#4f9fd4' : '#e37ca0', 3)
        b(-5, -78, 10, 70, 2, wood, ink)
        b(-52, -102, 104, 44, 9, k === 'hire' ? '#ffe9b0' : k === 'build' ? '#dbeeff' : '#ffe4ec', ink, 2.5)
        label(t(k === 'hire' ? 'ui.hirepad' : k === 'build' ? 'ui.buildpad' : p.key), 0, -84, 17, ink)
        if (k === 'hire') at(-38, -98, 0.62, () => head(3))
        else if (k === 'build') at(-38, -94, 0.9, () => glyphGear())
        else petal(-38, -96, 9, '#ffb3c6')
        return
      }
      if (k === 'deco') {
        decoration(p.deco)
        return
      }
      if (k === 'gate' || k === 'dock') {
        // A small pier. Broken planks before the region is open.
        e(0, -10, 96, 26, '#3f7a7a44')
        for (let j = 0; j < 8; j++) {
          const broken = !state && k === 'gate' && j > 2 && j % 2
          b(-96 + j * 24, -46 + (broken ? 6 : 0), 22, 36, 2, broken ? '#9b6c45' : j % 2 ? '#d99a55' : '#c98a4a', '#8a5a36', 1.5)
        }
        for (const a of [-92, 92]) {
          b(a - 5, -60, 10, 40, 2, '#8d5a3a', ink)
          e(a, -62, 7, 4, honey, ink)
        }
        if (state || k === 'dock') {
          at(60, -58, 0.45, () => boat(0, 0, 1))
          lantern(-92, -84, 0.7, '#ffa33a')
        } else {
          b(-40, -120, 80, 44, 8, '#ffe6af', ink, 2.5)
          b(-4, -78, 8, 36, 2, wood, ink)
          label(t('ui.gate'), 0, -106, 15)
          coin(-18, -88, 0.6)
          label(String(p.cost), 12, -88, 15)
        }
        return
      }
      if (k === 'source' && id === 'h.clay') {
        // The clay pit: wet reddish earth in a plank frame, a spade stuck in it.
        bedFrame('#b8643a')
        const r = rng(57)
        for (let j = 0; j < 26; j++) e(-62 + r() * 124, -44 - r() * 50, 5 + r() * 6, 3 + r() * 2, j % 2 ? '#a05430' : '#c8744a')
        line('#7a5a3a', 4, 52, -96, 60, -132)
        poly('#9aa4a8', ink, 1.5, 46, -100, 58, -92, 54, -82, 44, -88)
        return
      }
      if (k === 'source' && p.sweep) {
        // A meadow patch (v.m*) has no frame: the terrain paints one flowing meadow under all of them.
        if (!id.startsWith('v.m')) bedFrame(id === 'v.bush' ? '#926139' : id.startsWith('h') ? '#8c6a44' : id.startsWith('w') ? '#a67a3a' : id.startsWith('c') ? '#7a6a4a' : '#926139')
        const r = rng(56)
        for (let j = 0; j < 40; j++) {
          const x = -66 + r() * 132,
            y = -40 - r() * 52
          leaf(x, y, r() * 2, 1.3, j % 2 ? '#4f9a4f' : '#7bb95a')
        }
        if (id === 'h.osm') {
          b(-6, -140, 12, 70, 3, '#7b4f33', ink)
          for (const [a, d, rr] of [
            [-28, -150, 30],
            [28, -146, 30],
            [0, -172, 34],
          ]) {
            e(a, d, rr, rr * 0.8, '#5f9b4c', '', 0)
            e(a - 4, d - 6, rr * 0.8, rr * 0.55, '#8bc06a')
          }
        }
        return
      }
      if (k === 'source' && (id === 'v.bed' || id === 'v.bush' || id === 'h.mint' || id === 'h.mum' || id === 'h.osm')) {
        bedFrame(id === 'v.bush' ? '#926139' : id.startsWith('h') ? '#8c6a44' : '#926139')
        const r = rng(56)
        for (let j = 0; j < 31; j++) {
          const x = -66 + r() * 132,
            y = -46 - r() * 41
          leaf(x, y, r() * 2, 1.55, j % 2 ? '#438b46' : '#72ad3d')
        }
        for (let j = 0; j < 18; j++) {
          const x = -60 + (j % 6) * 24 + r() * 9,
            y = -93 + Math.floor(j / 6) * 20 + r() * 7
          if (id === 'v.bed') daisy(x, y, 10 + r() * 4, j % 4 ? white : '#ff9468')
          else if (id === 'v.bush') berry(x, y, 0.88)
          else if (id === 'h.mint') sprig(x, y + 4, j % 2 ? '#5fb56a' : '#7cc77a', 0.9)
          else if (id === 'h.mum') mum(x, y, 0.8)
          else osm(x, y, 0.85)
        }
        if (id === 'h.osm') {
          b(-6, -140, 12, 70, 3, '#7b4f33', ink)
          for (const [a, d, rr] of [
            [-28, -150, 30],
            [28, -146, 30],
            [0, -172, 34],
          ]) {
            e(a, d, rr, rr * 0.8, '#5f9b4c', '', 0)
            e(a - 4, d - 6, rr * 0.8, rr * 0.55, '#8bc06a')
          }
          for (let j = 0; j < 12; j++) osm(-40 + (j % 4) * 27, -175 + Math.floor(j / 4) * 18, 0.6)
        }
      } else if (id === 'v.nest') {
        bedFrame('#926139')
        b(-60, -92, 120, 42, 4, '#ecae5a', ink)
        b(-39, -85, 78, 34, 11, ink)
        poly(red, ink, 2, -73, -89, -49, -115, 49, -115, 73, -89)
        duck(-22, -63, 1.3)
        duck(25, -58, 0.84)
        for (let x = -32; x < 33; x += 16) e(x, -43, 6, 8, white, '#976543', 1.5)
      } else if (id === 'v.pail') {
        // Milk pail by the barn: a bucket of milk on straw.
        bedFrame('#a98a4a')
        for (let j = 0; j < 14; j++) line('#e8c86a', 2, -60 + j * 9, -44, -54 + j * 9, -60)
        b(-24, -98, 48, 46, [4, 4, 10, 10], '#c8c0b4', ink, 2.5)
        e(0, -98, 24, 8, '#fffaf0', ink, 2)
        line(ink, 3, -24, -100, 0, -124, 24, -100)
        at(44, -62, 0.9, () => item(38))
      } else if (id === 'v.wool') {
        // Shearing bench: a stool, clippers and a heap of fleece.
        bedFrame('#8c6a44')
        b(-50, -70, 44, 10, 3, '#a97246', ink, 2)
        for (const a of [-46, -12]) b(a, -60, 6, 20, 1, '#8a5a3a', ink, 1.5)
        for (const [a, d] of [
          [20, -70],
          [40, -76],
          [30, -88],
          [50, -90],
        ])
          e(a, d, 15, 11, '#fffaf0', ink, 1.6)
        line('#8a8d88', 3, -40, -84, -22, -98)
        line('#8a8d88', 3, -40, -98, -22, -84)
      } else if (id === 't.pond') {
        bedFrame('#60b6b4')
        lilypad(-38, -60)
        lilypad(19, -71)
        petal(20, -82, 16, '#ffa3ba')
        root(47, -47)
        root(-11, -50)
      } else if (id === 'f.net') {
        b(-70, -34, 140, 20, 4, '#c9a26a', ink, 2)
        b(-60, -84, 120, 54, 8, '#d8b27a', ink, 2.5)
        for (let j = 0; j < 4; j++) line('#a9824a', 2, -56, -78 + j * 13, 56, -78 + j * 13)
        for (let j = 0; j < 6; j++) line('#a9824a', 2, -50 + j * 20, -82, -50 + j * 20, -34)
        for (const [x, y] of [
          [-32, -92],
          [4, -98],
          [36, -90],
        ])
          fish(x, y, 0.95, j2(x))
        for (let j = 0; j < 5; j++) line('#6f8fa8', 1.5, -70 + j * 10, -120, -20 + j * 14, -84)
        bucket(58, -42, 0.9)
      } else if (id === 'w.wheat') {
        bedFrame('#a67a3a')
        const r = rng(91)
        for (let j = 0; j < 24; j++) {
          const x = -62 + (j % 8) * 18 + r() * 6,
            y = -46 - Math.floor(j / 8) * 16 - r() * 6
          at(x, y, 0.95, () => item(30))
        }
      } else if (id === 'c.tea1' || id === 'c.tea2') {
        bedFrame(id === 'c.tea2' ? '#6a5a44' : '#7a6a4a')
        for (let row = 0; row < 2; row++)
          for (let j = 0; j < 4; j++) {
            const x = -54 + j * 36 + (row ? 18 : 0),
              y = -58 - row * 22
            e(x, y, 19, 11, '#4f9a4a', '#2f6a3a', 1.5)
            e(x - 3, y - 4, 12, 6, '#7cc46a')
          }
        if (id === 'c.tea2') {
          for (let j = 0; j < 7; j++) b(-72 + j * 21, -104, 19, 14, 3, j % 2 ? '#a89a88' : '#8f8070', '#5e5a50', 1.5)
          for (let j = 0; j < 4; j++) {
            e(-48 + j * 32, -118, 17, 10, '#4f9a4a', '#2f6a3a', 1.5)
            e(-51 + j * 32, -122, 11, 6, '#7cc46a')
          }
        }
      } else if (id === 'v.hive') {
        bedFrame('#8c6a44')
        for (const a of [-36, 30]) {
          b(a - 24, -96, 48, 44, 5, '#ffd27a', ink, 2.5)
          for (let j = 0; j < 3; j++) line('#c98a2f', 2.5, a - 20, -88 + j * 12, a + 20, -88 + j * 12)
          poly('#d97a3a', ink, 2, a - 30, -96, a, -114, a + 30, -96)
          e(a, -70, 4, 3, ink)
        }
        for (let j = 0; j < 6; j++) {
          e(-70 + j * 28, -120 - (j % 2) * 12, 5, 3.5, gold, ink, 1.2)
          e(-70 + j * 28 - 2, -124 - (j % 2) * 12, 3, 2, '#ffffffaa')
        }
      } else if (id === 't.mill') {
        counter(honey, '#edc27a')
        b(-39, -111, 78, 53, 4, '#ffe0a3', ink)
        for (let j = 0; j < 4; j++) at(0, -89, 1, () => b(-6, -35, 12, 34, 3, white, ink), (j * Math.PI) / 2 + 0.64)
        e(0, -89, 8, 8, wood, ink)
        at(41, -64, 1.34, () => item(4))
      } else if (id === 'h.well') {
        e(0, -26, 48, 20, '#8f9a8c', '#5e6a5c', 3)
        b(-40, -70, 80, 44, 8, '#b4bdb6', '#5e6a5c', 2.5)
        e(0, -70, 40, 12, '#2f6a8a', '#5e6a5c', 2)
        for (const a of [-44, 44]) b(a - 4, -124, 8, 60, 2, '#8d5a3a', ink)
        poly('#c9733c', ink, 2.5, -62, -118, 0, -148, 62, -118)
        b(-54, -120, 108, 8, 3, '#a65a46', ink, 1.5)
        line('#4a3a2a', 2, 0, -118, 0, -90)
        bucket(0, -84, 0.8)
      } else if (id === 'i.paper' || id === 'n.cpaper' || id === 'n.candle' || id === 'n.sugar') {
        counter(honey, '#e6d4b4')
        for (let j = 0; j < 2; j++) b(-56, -112 + j * 26, 112, 8, 2, '#c98a4a', ink, 1.5)
        for (let j = 0; j < 6; j++)
          at(-45 + (j % 3) * 45, -118 + Math.floor(j / 3) * 26, 0.8, () => item(id === 'i.paper' ? 20 : id === 'n.cpaper' ? 23 : id === 'n.candle' ? 24 : 26))
      } else if (k === 'make' && id === 'w.nmill') {
        // The second windmill grinds for the noodle house (1.17.0): the tower is painted in the land, so
        // only the millstones by its door and the flour sacks are drawn here (the renderer turns its blades).
        e(-66, -22, 30, 10, '#a8a8a0', ink, 2)
        e(-66, -30, 26, 8, '#c8c8c0', ink, 2)
        e(-66, -30, 4, 2.5, '#6a6a60')
        for (const a of [56, 76]) {
          b(a - 9, -40, 18, 26, [6, 6, 3, 3], '#f4ecd8', ink, 1.6)
          line('#c8b88a', 1.5, a - 5, -32, a + 5, -32)
        }
      } else if (k === 'make' && id === 'h.kiln') {
        // The big kiln: a brick dome with an arched mouth (the pieces inside and the fire are drawn by the
        // renderer) and a chimney.
        e(0, -16, 92, 16, '#71492730')
        b(-78, -48, 156, 34, 6, '#a8583a', ink, 2.5)
        c.beginPath()
        c.ellipse(0, -48, 72, 70, 0, Math.PI, 0)
        c.closePath()
        paint('#c0683e', ink, 2.5)
        for (const [y, w] of [[-62, 66], [-82, 58], [-100, 44]] as [number, number][]) line('#9a4a2a', 1.5, -w, y, w, y)
        for (const a of [-50, -20, 20, 50]) line('#9a4a2a', 1.5, a, -48, a, -16)
        c.beginPath()
        c.ellipse(0, -30, 34, 30, 0, Math.PI, 0)
        c.closePath()
        paint('#3a2420', ink, 2)
        b(38, -150, 22, 56, 3, '#a04a32', ink, 2)
        b(34, -156, 30, 10, 2, '#7a3a2a', ink, 1.6)
      } else if (k === 'make') {
        const clay = id === 'h.wheel' || id === 'h.press' || id === 'h.vase'
        const noodle = id.startsWith('w.n')
        counter(id.startsWith('n.d') ? '#f4d4a8' : clay ? '#e8c8a0' : noodle ? '#f4ecd8' : '#fbd488', id === 'v.wrap' ? '#eb8c75' : id.startsWith('n.d') ? '#c8584a' : clay ? '#b8643a' : noodle ? '#4f7fb8' : '#e4a254')
        if (id === 'w.npull') {
          // Noodle pulling table: a long floured board, a ball of dough; the strands are drawn while pulling.
          b(-62, -80, 124, 14, 4, '#f4ecd8', ink, 1.8)
          for (const [a, d] of [[-40, -84], [-10, -82], [20, -86], [46, -83]]) e(a, d, 5, 2, '#ffffff')
          at(-46, -88, 1.2, () => item(46))
        } else if (id === 'w.nsoup') {
          // Soup pot: a big pot of broth and a stack of bowls.
          b(-50, -100, 60, 40, [6, 6, 14, 14], '#5a5a5a', ink, 2.5)
          e(-20, -100, 30, 8, '#f0e0b0', ink, 2)
          for (let k = 0; k < 4; k++) e(38, -70 - k * 8, 16, 5, '#f4f4ec', ink, 1.4)
        } else if (id === 'w.nscpan') {
          // Scallion oil pan: a wok with glossy noodles and chopped scallions.
          e(-8, -74, 42, 14, '#3a3a3a', ink, 2.5)
          e(-8, -76, 36, 10, '#c8904a')
          for (const a of [-30, -18, -4, 8, 18]) e(a, -78, 3, 1.6, '#3f8a3a')
          line('#6a4a2a', 6, 34, -76, 64, -88)
          at(48, -96, 1.2, () => item(58))
        } else if (id === 'w.negg') {
          // Egg noodle pan: eggs frying next to bowls.
          e(-16, -74, 36, 13, '#3a3a3a', ink, 2.5)
          for (const a of [-30, -4]) {
            e(a, -76, 10, 6, '#ffffff')
            e(a, -77, 4, 3, '#ffb43a')
          }
          at(36, -80, 1.3, () => item(61))
        } else if (id === 'h.wheel') {
          // Potter's wheel: a round wheel with a cup rising on it, a bowl of water.
          e(-14, -74, 40, 11, '#8a6a4a', ink, 2)
          e(-14, -78, 34, 8, '#a8845a')
          b(-26, -102, 24, 24, [3, 3, 8, 8], '#d8ccb8', ink, 1.8)
          e(-14, -102, 12, 4, '#c8bca8', ink, 1.2)
          e(40, -76, 18, 8, '#e8eef2', ink, 1.6)
          e(40, -78, 14, 5, '#9fd8f0')
        } else if (id === 'h.press') {
          // Pot press: rows of terracotta pots drying on the bench.
          for (let k = 0; k < 4; k++) at(-42 + k * 28, -78, 1.1, () => item(55))
        } else if (id === 'h.vase') {
          // Vase table: vases with flowers and a bouquet waiting to be split.
          at(-30, -80, 1.4, () => item(56))
          at(6, -78, 1.2, () => item(54))
          at(40, -78, 1.2, () => item(5))
        } else if (id === 'n.ddough') {
          // Dough table: a big flour bowl, a ball of dough and a rolling pin.
          e(-28, -84, 30, 14, '#e8eef2', ink, 2)
          e(-28, -88, 26, 8, '#fffaf0')
          e(22, -86, 22, 15, '#fff4dc', ink, 2)
          line('#a8783a', 6, 0, -70, 52, -62)
          for (const [a, d] of [[-40, -94], [-20, -92], [10, -98]]) e(a, d, 3, 2, '#ffffff')
        } else if (id === 'n.dfill') {
          // Filling table: a chopping board with chives, a few eggs, a bowl of filling.
          b(-58, -84, 60, 14, 4, '#d8b88a', ink, 1.8)
          for (let k = 0; k < 6; k++) line('#4f9a4a', 2, -52 + k * 8, -82, -50 + k * 8, -74)
          for (const [a, d] of [[-20, -90], [-8, -92], [-14, -98]]) e(a, d, 6, 7.5, '#fff6e6', ink, 1.4)
          at(32, -80, 1.6, () => item(47))
        } else if (id === 'n.dwrap') {
          // Wrapping table: rows of fresh dumplings on a floured board.
          b(-58, -86, 116, 18, 4, '#f4ead8', ink, 1.8)
          for (let k = 0; k < 6; k++) at(-46 + k * 18, -80, 0.8, () => item(48))
        } else if (id === 'n.dsteam') {
          // The big steamer: a brick stove with a pot of boiling water; baskets stack up on top (drawn
          // by the renderer, one tier per load).
          b(-48, -60, 96, 22, 4, '#b8584a', ink, 2)
          for (const a of [-30, 0, 30]) b(a - 12, -56, 24, 10, 2, '#a04a3a')
          e(0, -64, 40, 10, '#6a6a6a', ink, 2)
          e(0, -66, 34, 7, '#9fd8f0')
        } else if (id === 'n.dfry') {
          // Frying pan with a row of golden dumplings.
          e(0, -72, 46, 16, '#3a3a3a', ink, 2.5)
          e(0, -74, 40, 12, '#5a5a5a')
          line('#6a4a2a', 6, 44, -72, 74, -82)
          for (let k = 0; k < 5; k++) at(-28 + k * 14, -76, 0.6, () => item(50))
        } else if (id === 'n.dpot') {
          // A pot of sweet soup with white rice balls bobbing.
          b(-34, -96, 68, 38, [6, 6, 14, 14], '#5a5a5a', ink, 2.5)
          e(0, -96, 34, 9, '#e86a5a', ink, 2)
          for (const [a, d] of [[-14, -98], [0, -95], [14, -98], [-6, -100], [8, -101]]) e(a, d, 5, 4, '#ffffff', '#d8d0c0', 1)
        } else if (id === 'v.cheese') {
          // Cheese dairy: a wheel of cheese with a wedge cut out, on a board.
          b(-40, -84, 80, 12, 5, '#d9a24a', ink, 2)
          e(0, -84, 40, 14, '#f4c95a', ink, 2)
          e(0, -94, 40, 14, '#f7d96a', ink, 2)
          poly('#f1be4a', ink, 1.8, 0, -94, 34, -100, 36, -88)
          for (const [a, d] of [
            [-18, -96],
            [6, -100],
            [-4, -90],
          ])
            e(a, d, 3, 2, '#e0a83a')
          at(-60, -70, 0.8, () => item(38))
        } else if (id === 'v.icecream') {
          // Ice cream churn: a wooden bucket with a crank, a cone on the side.
          b(-26, -108, 52, 50, 6, '#a97246', ink, 2.5)
          for (const a of [-14, 0, 14]) line('#7a4e30', 1.5, a, -106, a, -60)
          b(-30, -112, 60, 10, 3, '#c8c0b4', ink, 2)
          line(ink, 3, 0, -112, 0, -126, 16, -126)
          e(16, -126, 4, 4, '#e35a4a', ink, 1.5)
          at(48, -70, 0.9, () => item(40))
        } else if (id === 'v.spin') {
          // Spinning wheel: a spoked wheel on a stand and a ball of yarn.
          e(-12, -92, 30, 30, '', '#7a4e30', 5)
          e(-12, -92, 30, 30, '', ink, 1.5)
          for (let j = 0; j < 6; j++) line('#7a4e30', 2.5, -12, -92, -12 + Math.cos(j) * 28, -92 + Math.sin(j) * 28)
          e(-12, -92, 5, 5, ink)
          b(-36, -64, 72, 8, 3, '#a97246', ink, 2)
          line(ink, 2.5, -12, -64, -12, -92, 30, -74)
          at(40, -78, 0.9, () => item(43))
        } else if (id === 't.knit') {
          // Knitting table: needles crossed over a half-knitted scarf.
          b(-40, -84, 80, 18, 4, '#d94e5a', ink, 2)
          for (let a = -34; a < 36; a += 10) b(a, -84, 5, 18, 1, a % 20 ? '#f6e9b0' : '#d94e5a')
          line('#8a6a4a', 3, -30, -96, 10, -120)
          line('#8a6a4a', 3, 30, -96, -10, -120)
          e(-30, -96, 3, 3, ink)
          e(30, -96, 3, 3, ink)
          at(-56, -70, 0.8, () => item(43))
        } else if (id === 'c.milktea') {
          // Milk tea table: a tall cup with a straw next to a jug of milk.
          b(-30, -104, 24, 42, [4, 4, 8, 8], '#f1d2a8', ink, 2)
          b(-30, -92, 24, 30, [0, 0, 8, 8], '#c58a4c')
          line(ink, 3, -16, -110, -10, -130)
          b(4, -98, 26, 36, 5, '#fffaf0', ink, 2)
          b(4, -102, 30, 8, 3, '#dfe7ea', ink, 1.5)
          e(32, -84, 6, 10, '', ink, 2.5)
          at(50, -70, 0.8, () => item(33))
        } else if (id === 'v.wrap') {
          b(-33, -72, 72, 22, 4, '#fff4d6', '#ab6443', 2)
          for (let j = -1; j <= 1; j++) daisy(-45 + j * 11, -100 + Math.abs(j) * 12, 11)
          b(-61, -78, 32, 22, 6, '#57b7a3', ink)
          at(2, -75, 1.18, () => item(5), 0.9)
          b(38, -82, 16, 24, 4, red, ink)
          b(35, -85, 22, 6, 2, honey, ink)
          b(35, -63, 22, 5, 2, honey, ink)
          for (const j of [-1, 1]) e(j * 11, -30, 11, 7, '#ffd3af', '#ad4535', 2, j * 0.35)
          e(0, -30, 6, 6, red, ink)
        } else if (id === 'v.pack') {
          for (let a = -1; a <= 1; a++) at(a * 35, -68, 1, () => item(6))
        } else if (id === 't.oven') {
          b(-50, -114, 100, 65, 14, '#da7346', ink, 3)
          b(-35, -98, 70, 39, 12, ink)
          bun(0, -77)
        } else if (id === 't.build') {
          bun(-33, -66)
          at(27, -75, 1.4, () => item(11))
        } else if (id === 'h.rack') {
          for (const a of [-54, 54]) b(a - 4, -130, 8, 72, 2, '#8d5a3a', ink)
          for (let j = 0; j < 3; j++) {
            line('#8d5a3a', 3, -54, -124 + j * 22, 54, -124 + j * 22)
            for (let x = -40; x <= 40; x += 20) sprig(x, -112 + j * 22, j ? '#9bb563' : '#5fb56a', 0.7)
          }
        } else if (id === 'h.pot') {
          b(-30, -100, 60, 40, 12, '#8a5a4a', ink, 3)
          e(0, -100, 30, 8, '#a56a58', ink)
          c.beginPath()
          c.arc(34, -82, 12, -1.3, 1.3)
          paint('', ink, 4)
          b(-6, -112, 12, 12, 3, '#c98a4a', ink, 1.5)
          for (let j = 0; j < 3; j++) e(-10 + j * 10, -118 - j * 8, 5, 3, '#ffffff88')
          at(-48, -70, 1, () => item(16))
        } else if (id === 'h.stove') {
          b(-52, -84, 104, 30, 9, '#6a4a3a', ink, 3)
          b(-30, -108, 60, 30, 10, '#d08a3a', ink, 3)
          e(0, -108, 30, 8, '#f0b35c', ink)
          for (let j = 0; j < 4; j++) e(-20 + j * 13, -70, 5, 7, j % 2 ? '#ff7a2a' : '#ffc04a')
          at(44, -72, 1, () => item(17))
        } else if (id === 'f.grill') {
          b(-52, -84, 104, 30, 9, '#4a4d49', ink, 3)
          for (let a = -2; a <= 2; a++) line('#878274', 3, a * 17 - 6, -60, a * 17 + 4, -77)
          for (let j = 0; j < 4; j++) e(-24 + j * 16, -92, 5, 7, j % 2 ? '#ff7a2a' : '#ffc04a')
          for (const x of [-26, 14]) fish(x, -104, 1.05, '#d9823a')
          at(48, -70, 1, () => item(29))
        } else if (id === 'f.dry') {
          for (const a of [-54, 54]) b(a - 4, -130, 8, 72, 2, '#8d5a3a', ink)
          for (let j = 0; j < 2; j++) {
            line('#8d5a3a', 3, -54, -124 + j * 26, 54, -124 + j * 26)
            for (let x = -40; x <= 40; x += 20) at(x, -108 + j * 26, 0.8, () => item(34))
          }
        } else if (id === 'w.mill') {
          poly('#efe0c4', ink, 3, -46, -58, -30, -158, 30, -158, 46, -58)
          for (let j = 0; j < 4; j++) line('#c9b08a', 2, -40 + j * 3, -78 - j * 22, 40 - j * 3, -78 - j * 22)
          poly('#b84a3a', ink, 2.5, -36, -158, 0, -178, 36, -158)
          b(-12, -92, 24, 34, 9, '#7a4a3a', ink, 2)
          e(0, -120, 9, 9, '#cfe4f0', ink, 2)
          e(0, -150, 12, 12, wood, ink, 2.5)
          at(44, -66, 1.1, () => item(4))
        } else if (id === 'w.oven') {
          b(-50, -114, 100, 65, 14, '#c8864a', ink, 3)
          b(-35, -98, 70, 39, 12, ink)
          at(0, -78, 1.2, () => item(31))
          for (let j = 0; j < 3; j++) e(-14 + j * 14, -68, 4, 6, j % 2 ? '#ff7a2a' : '#ffc04a')
        } else if (id === 'w.churn') {
          b(-50, -110, 100, 50, 6, '#fff3dc', ink, 2.5)
          for (let j = 0; j < 2; j++) at(-30 + j * 28, -86, 1, () => item(35))
          at(30, -88, 1, () => item(7))
        } else if (id === 'c.roast') {
          b(-52, -84, 104, 30, 9, '#6a4a3a', ink, 3)
          e(0, -96, 34, 13, '#3f3f3f', ink, 3)
          e(0, -100, 30, 8, '#575757')
          for (let j = 0; j < 4; j++) leaf(-18 + j * 12, -104 - (j % 2) * 4, j * 0.8, 0.9, '#5fa858')
          for (let j = 0; j < 3; j++) e(-10 + j * 10, -124 - j * 8, 5, 3, '#ffffff88')
          at(46, -70, 1, () => item(33))
        } else if (id === 'c.blend') {
          b(-50, -110, 100, 50, 6, '#f6ecd6', ink, 2.5)
          at(-28, -86, 1, () => item(36))
          at(4, -88, 1, () => item(22))
          at(32, -86, 1, () => item(33))
        } else if (id === 'v.jar') {
          for (let a = -1; a <= 1; a++) at(a * 35, -70, 1, () => item(22))
          e(0, -100, 30, 10, '#ffd27a', ink, 2)
        } else if (id === 'n.lamp') {
          for (const a of [-50, 50]) b(a - 4, -128, 8, 70, 2, '#8d5a3a', ink)
          line('#8d5a3a', 3, -50, -124, 50, -124)
          for (const [a, col] of [
            [-30, '#ff6b4a'],
            [0, '#ffa33a'],
            [30, '#ff7fa8'],
          ] as [number, string][])
            lantern(a, -104, 0.85, col)
          at(0, -66, 0.9, () => item(23))
        } else if (id === 'n.tang') {
          b(-50, -110, 100, 50, 6, '#f6ecd6', ink, 2.5)
          for (let j = 0; j < 3; j++) at(-30 + j * 30, -88, 0.8, () => item(27))
          e(0, -60, 20, 8, '#ffb347', ink, 2)
        } else {
          b(-52, -84, 104, 30, 9, '#4a4d49', ink, 3)
          for (let a = -2; a <= 2; a++) line('#878274', 3, a * 17 - 6, -60, a * 17 + 4, -77)
          if (id === 't.griddle') for (const x of [-24, 18]) at(x, -74, 1.15, () => item(10))
          else {
            b(-30, -98, 60, 36, 12, id === 'v.pot' ? red : '#6f8587', ink, 3)
            e(0, -96, 31, 8, id === 'v.pot' ? '#ab3128' : gold, ink)
            if (id === 'v.pot') berry(3, -100)
            else root(4, -98)
          }
        }
      } else if (k === 'shelf' && id === 'w.nshelf') {
        // The noodle counter: a blue and white awning, bowls lined up, a hanging noodle-shop flag.
        counter('#f4ecd8', '#4f7fb8')
        canopy('#3f6fb0')
        for (let k = 0; k < 3; k++) at(-40 + k * 40, -74, 1.2, () => item(59 + k))
        line('#8a6a4a', 3, 66, -150, 66, -96)
        b(58, -150, 30, 44, 2, '#3f6fb0', ink, 1.6)
        for (const y of [-138, -126, -114]) line('#ffffff', 2, 64, y, 82, y)
      } else if (k === 'shelf' && id === 'h.pshelf') {
        // The pottery counter: a terracotta awning and stepped shelves of cups, pots and vases.
        counter('#e8c8a0', '#b8643a')
        canopy('#c0683e')
        b(-58, -92, 116, 8, 2, '#a8784a', ink, 1.5)
        for (let k = 0; k < 4; k++) at(-45 + k * 30, -100, 0.95, () => item([54, 55, 56, 54][k]))
        for (let k = 0; k < 3; k++) at(-30 + k * 30, -74, 1, () => item([55, 54, 55][k]))
      } else if (k === 'shelf' && id === 'g.shed') {
        // 守护田园's supply shed (1.21.0): a little plank shed with a green roof, crates by the door.
        b(-62, -120, 124, 96, 4, '#c89058', ink, 3)
        for (let j = 1; j < 6; j++) line('#a8703a', 1.5, -62 + j * 21, -116, -62 + j * 21, -26)
        poly('#4a9160', ink, 3, -74, -114, 0, -156, 74, -114)
        b(-18, -86, 36, 62, [12, 12, 0, 0], '#7a4a2a', ink, 2.5)
        for (const a of [-50, 30]) {
          b(a, -44, 22, 20, 2, '#d8a85a', ink, 1.6)
          line('#a8783a', 1.4, a, -34, a + 22, -34)
        }
        at(44, -60, 0.7, () => item(22))
        at(-40, -60, 0.7, () => item(44))
      } else if (k === 'shelf' && id === 'n.dshelf') {
        // The dumpling house counter: a red awning with lanterns and a stack of steamer baskets.
        counter('#f4d4a8', '#c8584a')
        canopy('#c8384a')
        for (const a of [-62, 62]) lantern(a, -118, 0.55, '#ff6b4a')
        for (let k = 0; k < 3; k++) {
          e(-30, -62 - k * 12, 20, 6, '#a8783a', ink, 1.4)
          b(-50, -70 - k * 12, 40, 9, 2, '#d8a85a', ink, 1.4)
        }
        at(18, -72, 1.1, () => item(49))
      } else if (k === 'shelf') {
        counter('#ffd78a', p.r === 1 ? '#c9a06a' : p.r === 4 ? '#6a4a7a' : p.r === 5 ? '#4f86a8' : p.r === 6 ? '#c9a04a' : '#79bda0')
        canopy(['#32967d', '#a0722f', '#5f8fb0', '#c0613f', '#d64c8a', '#3f8fc9', '#d9a23a', '#4a9160'][p.r] || '#32967d')
        for (let j = -1; j < 2; j++) {
          b(j * 40 - 19, -73, 38, 23, 4, '#ad6c3a', ink)
          b(j * 40 - 18, -64, 36, 10, 1, '#e1a25c', '#885236')
        }
        petal(0, -33, 12)
      } else if (k === 'till' || k === 'pass' || k === 'desk') {
        counter('#f5c576', k === 'pass' ? '#efa659' : k === 'desk' ? '#8fb3c9' : '#f58e52')
        if (k === 'desk') {
          b(-60, -126, 120, 44, 8, '#f3e7d2', ink, 2.5)
          label(t('s.desk'), 0, -104, 18, '#4a6a8a')
          e(43, -64, 11, 10, gold, ink)
          b(30, -61, 26, 5, 1, wood, ink)
          e(43, -76, 3, 3, honey, ink)
          b(-50, -84, 30, 22, 3, '#8a5a3a', ink)
          for (let j = 0; j < 3; j++) b(-46 + j * 9, -80, 5, 7, 1, gold)
        } else canopy(id === 'c.house' ? '#4a9160' : '#ec6b42')
        if (k === 'till') {
          b(-27, -84, 54, 28, 6, '#518c80', ink)
          b(-30, -66, 60, 13, 3, '#76b4a3', ink)
          b(-17, -89, 34, 16, 3, dark, ink)
          label(t('ui.coin'), 0, -81, 13, '#fff0a0')
          for (const a of [-12, 0, 12]) b(a - 3, -70, 6, 5, 1, white)
        } else if (k === 'pass') at(0, -69, 1.2, () => item(p.item))
        if (k !== 'desk') {
          e(43, -64, 11, 10, gold, ink)
          b(30, -61, 26, 5, 1, wood, ink)
          e(43, -76, 3, 3, honey, ink)
        }
        coin(0, -31, 0.84)
      } else if (k === 'ferry') {
        b(-60, -64, 120, 46, 6, '#c98a4a', ink, 2.5)
        for (let j = 0; j < 3; j++) line('#8a5a36', 2, -56, -58 + j * 14, 56, -58 + j * 14)
        b(-64, -70, 128, 10, 3, '#d99a55', ink, 2)
        label(t('s.crate'), 0, -40, 15, white)
        at(50, -80, 0.3, () => boat(0, 0, 1))
      } else if (k === 'land') {
        // Landing platform: planks, two bollards, a painted arrival mark.
        b(-70, -44, 140, 28, 4, '#d99a55', ink, 2.5)
        for (let j = 0; j < 7; j++) line('#ae6d3e', 1.5, -62 + j * 20, -44, -62 + j * 20, -16)
        for (const a of [-62, 62]) {
          b(a - 5, -62, 10, 24, 3, wood, ink)
          e(a, -64, 7, 4, honey, ink)
        }
        b(-40, -36, 80, 14, 3, '#ffe6a8', '#8a5a36', 1.5)
        label(t('s.land'), 0, -29, 13, '#503d2e')
        poly('#4f86a8', ink, 2, -18, -86, 18, -86, 0, -68)
      } else if (k === 'table') {
        for (const a of [-1, 1]) b(58 * a - 14, -79, 28, 50, 7, honey, ink)
        b(-10, -45, 20, 32, 3, wood, ink)
        e(0, -47, 56, 27, wood, ink)
        e(0, -54, 56, 26, '#ffe6b0', ink, 2.4)
        for (let j = -2; j < 3; j++) line('#de885c', 2, j * 13, -74, j * 13, -34)
        e(0, -55, 23, 13, white, ink)
      } else if (k === 'room') {
        // state: 0 clean 1 occupied 2 dirty (bits 4 = no towel)
        b(-72, -120, 144, 100, 6, '#f6e9d2', '#7a5a3a', 3)
        poly('#7a8fb0', '#4a5a7a', 3, -84, -118, 0, -152, 84, -118)
        b(-72, -120, 144, 8, 2, '#8fa3c0', '#4a5a7a', 1.5)
        b(-60, -100, 46, 40, 5, '#8ccfe8', '#5a3d2e', 2.5)
        line('#e5f8ff', 2, -37, -98, -37, -62)
        line('#e5f8ff', 2, -58, -80, -16, -80)
        b(12, -72, 50, 52, [6, 6, 0, 0], '#8a5a3a', ink, 2)
        b(16, -68, 42, 44, [6, 6, 0, 0], '#b57a4a')
        e(37, -50, 3, 3, gold)
        b(-62, -56, 50, 32, 4, state === 2 ? '#d9b9a6' : '#f0b7b7', ink, 2)
        b(-60, -62, 46, 12, 3, state === 2 ? '#bfa08c' : white, ink, 1.5)
        if (state === 2) {
          for (const [a, d] of [
            [-50, -40],
            [-30, -36],
            [-40, -46],
          ])
            e(a, d, 6, 3, '#a08070', ink, 1)
        }
        if (state === 1) at(-38, -78, 0.5, () => head(6))
        for (const a of [-64, 60]) b(a - 3, -20, 6, 10, 1, '#8a5a3a', ink)
        daisy(70, -18, 6)
      } else if (k === 'bath') {
        b(-62, -116, 124, 96, 6, '#dfeef3', '#5a7a8a', 3)
        poly('#6f9ab0', '#4a5a7a', 3, -74, -114, 0, -140, 74, -114)
        b(-20, -76, 40, 56, [6, 6, 0, 0], '#7f8f9a', ink, 2)
        b(-16, -72, 32, 48, [6, 6, 0, 0], '#9fb3bf')
        for (const a of [-46, 34]) {
          b(a, -104, 12, 20, 3, '#ffffff', '#5a7a8a', 1.5)
          e(a + 6, -94, 4, 4, '#c9dde6')
        }
        e(0, -92, 20, 8, '#f6fbff', '#5a7a8a', 2)
        label('WC', 0, -92, 12, '#4a6a8a')
        paperRoll(-44, -34, 0.7)
      } else if (k === 'laundry') {
        counter('#cfe6ef', '#a9cfe0')
        b(-30, -124, 60, 60, 8, '#eef6f9', ink, 2.5)
        e(0, -96, 20, 20, '#6fb7e4', ink, 2.5)
        e(0, -96, 14, 14, '#aee0f7')
        e(-6, -100, 4, 3, '#ffffffaa')
        b(-26, -120, 52, 10, 3, '#c9dde6', ink, 1.5)
        e(18, -115, 3, 3, red)
        for (let j = 0; j < 3; j++) towel(-52, -70 + j * 8, 0.6)
      } else if (k === 'spring') {
        e(0, -40, 92, 36, '#5a8a9a', '#4a6a7a', 3)
        e(0, -44, 80, 28, '#9fdcee', '#6fb7c9', 2)
        e(-20, -52, 30, 10, '#ffffff55')
        for (let j = 0; j < 4; j++) e(-50 + j * 34, -66 - (j % 2) * 10, 12, 8, '#ffffff66')
        for (const [a, d] of [
          [-88, -30],
          [86, -34],
          [-70, -70],
          [70, -72],
        ])
          rock(a, d, 0.8)
        towel(76, -96, 0.8)
      } else {
        // Fallback: a plain bench.
        counter('#fbd488', '#e4a254')
      }
    },
    1.4,
  )
}
function glyphGear() {
  for (let j = 0; j < 8; j++) at(0, 0, 1, () => b(-3.5, -15, 7, 8, 2, '#5a7a9a'), (j * Math.PI) / 4)
  e(0, 0, 12, 12, '#5a7a9a')
  e(0, 0, 6, 6, white)
}
function head(k: number) {
  const hair = ['#492f2c', '#824834', '#503938', '#bb6c35', '#353c3a', '#6a4a3a', '#2d2d3a', '#9a5a3a', '#d8b06a'][k % 9]
  e(0, -1, 21, 21, hair, ink, 2.5)
  e(0, 3, 18, 16, '#ffdaac', ink, 1.6)
  e(-9, -10, 12, 8, hair, '', 0, -0.47)
  e(8, -10, 12, 7, hair, '', 0, 0.41)
  for (const j of [-1, 1]) {
    e(7 * j, 3, 2.4, 3.4, '#392824')
    e(7 * j - 0.5, 2, 0.75, 0.9, white)
    e(j * 12, 8, 3.8, 2, '#fa9981')
  }
  c.beginPath()
  c.arc(0, 7, 3, 0.15, 3)
  paint('', ink, 1.7)
}
const shirts = [
  '#ef6a37', '#4daea0', '#e59442', '#77a570', '#649bc5', '#f29f8e', '#c8a1cc', '#f8be48', '#68b2ad',
  '#d96a8a', '#8aa9d8', '#b0c850', '#ff9b5a', '#7a6fcf', '#5fc8a8', '#e8b04a', '#c86a5a', '#6a8fd8',
  '#9bd08a', '#f0a0c0', '#5aa0b8', '#d8905a', '#8a7ac8', '#f06a6a', '#6ab8d8', '#d8c05a', '#a85a8a', '#58b89a',
]
// Customers wear warm casual pastels (rose, peach, sand, sage); never a saturated uniform colour.
const casual = ['#f2a7a0', '#f7c88e', '#f1d2a0', '#e8c9b0', '#f0b8cf', '#c9d7a5', '#dcc8b8', '#f5c6a5', '#e9b9b1', '#efd9c6', '#cfd8c0', '#f4b6a6']
// Uniforms by job type: vest/apron colour (the whole torso), hat colour, trim.
export const uniform: Record<JobType, { apron: string; hat: string; trim: string }> = {
  farm: { apron: '#3f9a52', hat: '#e7c66b', trim: '#1f5a30' },
  kitchen: { apron: '#fffaf2', hat: '#ffffff', trim: '#9a928a' },
  inn: { apron: '#3b74d6', hat: '#3b74d6', trim: '#1f4590' },
  ship: { apron: '#ff7f2a', hat: '#ff7f2a', trim: '#a84d12' },
  shop: { apron: '#ffc81f', hat: '#ffc81f', trim: '#a8820f' },
  craft: { apron: '#8f5fd0', hat: '#8f5fd0', trim: '#5c3398' },
}
const lookType = (k: number): JobType => jobs.find((j) => j.look === k)?.type || 'shop'
// k: 0 player, 1..n helpers (by job look), guests pick casual looks.
export function person(k: number, frame = 0, guest = false) {
  return canvas(
    104,
    120,
    () => {
      c.translate(52, 110)
      const f = guest ? casual[k % casual.length] : shirts[k % shirts.length]
      const u = !guest && k > 0 ? uniform[lookType(k)] : null
      e(0, 0, 22, 6, '#58301f38')
      for (const j of [-1, 1]) {
        b(j * 8 - 5, -13 + j * frame * 3, 10, 12, 4, ink)
        b(j * 8 - 5, -13 + j * frame * 3, 10, 6, 2, '#74482e')
      }
      c.translate(0, -Math.abs(frame) * 2)
      if (k === 0) {
        e(-17, -38, 10, 15, ink)
        e(17, -38, 10, 15, ink)
      }
      for (const j of [-1, 1]) e(j * 15, -21 - j * frame * 3, 6, 8, '#ffcc94', ink)
      b(-14, -35, 28, 27, 9, u ? u.apron : f, ink, 2.5)
      if (u) {
        // The whole torso is the job colour: a vest with a white collar, a pocket and a name badge.
        b(-14, -35, 28, 27, 9, u.apron, ink, 2.5)
        poly('#fffdf5', ink, 1.4, -7, -35, 0, -27, 7, -35)
        b(-7, -20, 14, 7, 2, u.trim + '77')
        line(u.trim, 1.6, -7, -20, 7, -20)
        b(3, -31, 8, 5, 1, '#fffdf5', ink, 1.1)
        for (const d of [-26, -18]) e(0, d, 1.6, 1.6, u.trim)
      } else if (guest) {
        // Casual touches: a belt, a scarf or a little backpack, so no two shoppers look alike.
        if (k % 3 === 0) b(-12, -24, 24, 6, 2, '#ffffff66')
        if (k % 5 === 0) b(-13, -36, 26, 6, 3, '#f6e3a0', ink, 1.3)
        if (k % 4 === 2) b(-22, -33, 9, 16, 4, '#d98a6a', ink, 1.4)
      }
      at(0, -45, 1, () => head(k))
      if (k === 0) {
        e(0, -60, 30, 8, honey, ink, 2.4)
        b(-19, -78, 38, 18, 9, '#ffcf70', ink, 2.4)
        b(-19, -67, 38, 7, 3, '#d95335')
        e(0, -79, 14, 3, '#ffe5a2')
        leaf(22, -73, -0.55, 1)
        petal(18, -65, 9)
      } else if (!guest && u) {
        const type = lookType(k)
        if (type === 'kitchen') {
          // Tall chef's toque.
          b(-14, -82, 28, 24, 5, u.hat, '#b8b0a4', 2)
          e(-11, -84, 10, 9, u.hat, '#b8b0a4', 2)
          e(0, -88, 11, 10, u.hat, '#b8b0a4', 2)
          e(11, -84, 10, 9, u.hat, '#b8b0a4', 2)
          b(-14, -64, 28, 6, 2, '#eae2d6', '#b8b0a4', 1.5)
        } else if (type === 'farm') {
          // Wide straw hat with a green band.
          e(0, -60, 34, 9, u.hat, ink, 2.4)
          b(-17, -78, 34, 18, 9, u.hat, ink, 2.4)
          b(-17, -67, 34, 6, 2, u.apron)
        } else if (type === 'inn') {
          // Bandana with a knot at the side.
          b(-21, -72, 42, 14, 7, u.hat, ink, 2)
          poly(u.hat, ink, 2, 20, -68, 30, -58, 16, -58)
          e(21, -66, 4, 4, u.trim)
        } else if (type === 'ship') {
          // Dock cap with a long peak and an anchor badge.
          b(-19, -76, 38, 18, 8, u.hat, ink, 2)
          b(-4, -63, 30, 7, 3, u.hat, ink, 1.6)
          e(-6, -68, 5, 5, '#fff6d9', ink, 1.2)
          line(ink, 1.4, -6, -71, -6, -65)
        } else if (type === 'craft') {
          // Tilted beret.
          e(-5, -69, 22, 10, u.hat, ink, 2.2)
          e(-3, -76, 3, 3, u.trim)
        } else {
          // Shop cap with a dark band.
          b(-20, -72, 40, 14, 7, u.hat, ink, 2)
          b(-20, -63, 40, 5, 2, u.trim)
        }
      } else if (k % 4 === 1) {
        // Sun visor.
        b(-16, -66, 32, 6, 3, '#fff6ef', ink, 1.6)
        poly('#ffd9b3', ink, 1.6, -14, -60, 14, -60, 20, -54, -20, -54)
      } else if (k % 4 === 2) {
        e(-15, -63, 8, 8, '#613c33', ink)
        petal(-13, -63, 5, '#ff9f73')
      } else if (k % 4 === 3) {
        // Headband with a bow.
        b(-18, -68, 36, 6, 3, '#f0a7c0', ink, 1.6)
        e(12, -70, 5, 4, '#ff9fb0', ink, 1.2)
        e(20, -70, 5, 4, '#ff9fb0', ink, 1.2)
      } else {
        // Round glasses.
        for (const j of [-1, 1]) e(j * 7, -42, 5.5, 5.5, '#ffffff55', ink, 1.6)
        line(ink, 1.4, -1.5, -42, 1.5, -42)
      }
      if (!k) basket(-21, -23, 0.71)
    },
    1.6,
  )
}
// Harvest tools, one painter for all five tiers so the style stays consistent: a soft ink outline,
// a clear silhouette at 60–100 px, wood → iron → copper → red enamel → enchanted gold. Pushed tools
// (3, 4) are drawn without wheels; the renderer adds turning wheels at `toolWheels`.
export const toolWheels: Record<number, { x: number; y: number }> = { 3: { x: 18, y: 21 }, 4: { x: 23, y: 31 } }
const iron = '#d8dde0',
  ironShade = '#9ea6ab',
  copper = '#d9823a',
  handle = (x1: number, y1: number, x2: number, y2: number, w = 7, col = wood) => {
    line(ink, w + 3.5, x1, y1, x2, y2)
    line(col, w, x1, y1, x2, y2)
    line('#ffffff55', 1.6, x1 + 1.5, y1, x2 + 1.5, y2)
  },
  curve = (cx: number, cy: number, r: number, a0: number, a1: number, w: number, col: string, edge: string) => {
    c.beginPath()
    c.arc(cx, cy, r, a0, a1)
    paint('', ink, w + 3.5)
    c.beginPath()
    c.arc(cx, cy, r, a0, a1)
    paint('', col, w)
    c.beginPath()
    c.arc(cx, cy, r - w * 0.3, a0 + 0.15, a1 - 0.15)
    paint('', edge, 1.6)
  }
export function tool(level: number) {
  switch (level) {
    case 0:
      // Wooden sickle: a light wooden blade lashed to a short handle.
      handle(2, 30, 7, 2, 7)
      line('#6a3f2a', 2, 0, 22, 5, 24)
      line('#6a3f2a', 2, 0, 17, 5, 19)
      curve(-6, -6, 18, -0.3, 2.6, 7, '#e8b57a', '#fff0d0')
      break
    case 1:
      // Iron sickle: the same shape in bright iron, a red leather grip and a copper rivet.
      handle(2, 30, 7, 2, 7)
      b(-3, 20, 10, 6, 2, red, ink, 1.4)
      curve(-6, -6, 18, -0.3, 2.6, 7, iron, '#ffffff')
      e(6, 2, 2.6, 2.6, copper, ink, 1.2)
      break
    case 2:
      // Long scythe: a tall shaft with a cross grip, a copper ferrule and a wide iron blade.
      handle(12, 42, -8, -26, 6)
      handle(0, 10, 12, 16, 5, '#a66b3e')
      e(-8, -26, 5.5, 5.5, copper, ink, 1.8)
      curve(-4, -24, 26, 0.1, 2.3, 7.5, iron, '#ffffff')
      line(ironShade, 2, -20, -8, -4, 2)
      break
    case 3:
      // Push mower: a red enamel body on a copper frame, a brass reel, a long push handle.
      handle(14, -2, 30, -36, 6)
      b(-26, -6, 52, 26, 7, '#e35a4a', ink, 2.5)
      b(-24, -12, 48, 10, 4, copper, ink, 2)
      b(-22, 10, 44, 6, 2, '#ffd166')
      e(0, 6, 5, 5, gold, ink, 1.4)
      b(-28, 18, 56, 7, 3, ironShade, ink, 1.6)
      for (let j = 0; j < 5; j++) line('#fff3c0', 1.5, -22 + j * 11, 19, -18 + j * 11, 24)
      break
    default:
      // Harvester cart: enchanted gold with a glass hopper, a soft glow, sparkles and a petal flag.
      e(0, 6, 44, 36, '#fff6c855')
      handle(20, -8, 34, -36, 6)
      b(-32, -8, 64, 34, 9, '#e3b23a', ink, 2.5)
      b(-30, -2, 60, 6, 2, '#ffd166')
      b(-14, -28, 32, 20, 5, '#cfe4f0', ink, 2)
      line('#ffffffaa', 2.2, -9, -22, -2, -24)
      b(-36, 24, 72, 8, 3, ironShade, ink, 1.6)
      for (let j = 0; j < 7; j++) line('#fff3c0', 1.5, -30 + j * 10, 25, -27 + j * 10, 31)
      line('#7b4f33', 2.5, 24, -28, 24, -44)
      petal(26, -46, 6, '#ffb3c6', 5)
      for (const [a, d, k] of [
        [-34, -14, 0.7],
        [36, 10, 0.55],
        [-10, -36, 0.5],
      ])
        at(a, d, k, () => poly('#9be6ff', '', 0, 0, -10, 3, -3, 9, 0, 3, 2, 0, 10, -3, 2, -10, 0, -3, -3))
      break
  }
}
export function makeSprite(key: string) {
  return canvas(
    88,
    88,
    () => {
      c.translate(44, 44)
      if (key === 'coin') coin()
      else if (key === 'bag') {
        b(-13, -8, 26, 26, 4, '#f3d9a8', ink, 2)
        line(ink, 2.5, -7, -8, -7, -18, 7, -18, 7, -8)
        petal(0, 4, 6, '#ff9fb0')
      } else if (key.startsWith('job-')) {
        const type = key.slice(4) as JobType
        // The badge ring is the job colour, so the icon reads from across the scene.
        e(0, 0, 21, 21, '#fff6d9', uniform[type]?.apron || ink, 4)
        e(0, 0, 21, 21, '', ink, 1.2)
        if (type === 'farm') {
          line('#8a5a3a', 4, -2, 12, 4, 2)
          c.beginPath()
          c.arc(-4, -4, 10, -0.2, 2.5)
          paint('', '#d8dde0', 4.5)
          c.beginPath()
          c.arc(-4, -4, 10, -0.2, 2.5)
          paint('', ink, 1.6)
        } else if (type === 'kitchen') {
          e(-3, 1, 10, 9, '#4a4d49', ink, 1.8)
          e(-3, -1, 7, 5, '#8a8d88')
          line('#8a5a3a', 4, 7, -2, 15, -8)
        } else if (type === 'inn') {
          line('#8a5a3a', 3.5, -6, -10, 4, 6)
          poly('#e7c66b', ink, 1.8, 0, 2, 10, 10, 4, 14, -4, 10)
        } else if (type === 'ship') {
          b(-11, -7, 22, 18, 3, '#c98a4a', ink, 2)
          line('#8a5a36', 1.8, -11, -1, 11, -1)
          line('#8a5a36', 1.8, 0, -7, 0, 11)
        } else if (type === 'shop') {
          coin(0, 0, 0.9)
        } else {
          lantern(0, -2, 0.7, '#ff7fa8')
        }
      } else if (key === 'plant0') {
        line('#4f9a4f', 2.5, 0, 30, 0, 4)
        leaf(-6, 18, -0.6, 0.8, '#5fae5a')
        daisy(0, 0, 11, white)
      } else if (key === 'plant2') {
        e(0, 12, 18, 14, '#3f8a46', '#2f6a3a', 1.5)
        berry(-6, 8, 0.8)
        berry(7, 12, 0.8)
        berry(1, 18, 0.7)
      } else if (key === 'plant12') {
        line('#4f9a4f', 2.5, 0, 30, 0, 6)
        sprig(0, 4, '#5fb56a', 1.1)
      } else if (key === 'plant13') {
        line('#4f9a4f', 2.5, 0, 30, 0, 6)
        mum(0, 2, 1)
      } else if (key === 'plant14') {
        line('#6a8a3a', 2.5, 0, 30, 0, 6)
        osm(0, 2, 1.05)
      } else if (key === 'plant30') {
        at(0, 12, 1.5, () => item(30))
      } else if (key === 'plant45') {
        for (const a of [-5, -1, 3, 7]) line(a % 2 ? '#4f9a4a' : '#6fbe5a', 2.4, a * 0.5, 30, a, 2 + Math.abs(a))
      } else if (key === 'plant58') {
        for (const a of [-4, 0, 4]) {
          line('#f4f4e8', 2.6, a, 30, a, 22)
          line(a ? '#6fbe5a' : '#4f9a4a', 2.6, a, 22, a * 2, 2)
        }
      } else if (key === 'strand') {
        // One noodle strand (stretched and stacked by the renderer).
        b(-60, -1.2, 120, 2.4, 1, '#f8ecc8')
      } else if (key === 'plant52') {
        // A clay mound, dug from the pit.
        e(0, 22, 20, 9, '#a05430', ink, 1.6)
        e(-2, 17, 13, 7, '#c8744a')
        e(-5, 15, 5, 2.5, '#d8946a')
      } else if (key === 'flame') {
        // Kiln fire.
        poly('#ff8a3a', '', 0, -10, 10, -4, -12, 0, -2, 5, -16, 10, 10)
        poly('#ffd166', '', 0, -5, 10, -1, -4, 3, 2, 6, 10)
      } else if (key === 'smoke') {
        e(0, 0, 16, 11, '#8a7a7a66')
      } else if (key === 'glazed') {
        // The rare glaze: a tall vase in deep blue and gold with a shine.
        e(0, 22, 22, 6, '#00000022')
        c.beginPath()
        c.moveTo(-8, -26)
        c.bezierCurveTo(-26, -6, -24, 18, -10, 22)
        c.lineTo(10, 22)
        c.bezierCurveTo(24, 18, 26, -6, 8, -26)
        c.closePath()
        paint('#2f5fb0', ink, 2.5)
        b(-9, -32, 18, 8, 2, '#e8b83a', ink, 1.8)
        for (const y of [-10, 4]) line('#f0c84a', 3, -18, y, 18, y)
        e(0, -3, 8, 5, '#ffd166', ink, 1)
        line('#ffffffcc', 3, -12, -14, -14, 8)
      } else if (key === 'steamtier') {
        // One bamboo steamer tier (stacked by the renderer).
        e(0, 8, 34, 9, '#a8783a', ink, 2)
        b(-34, -4, 68, 13, 3, '#d8a85a', ink, 2)
        for (const a of [-24, -8, 8, 24]) line('#b8884a', 1.5, a, -3, a, 8)
        e(0, -4, 34, 8, '#e8c07a', ink, 1.6)
      } else if (key === 'steamlid') {
        c.beginPath()
        c.ellipse(0, 0, 36, 16, 0, Math.PI, 0)
        c.closePath()
        paint('#d8a85a', ink, 2)
        line('#b8884a', 1.5, -24, -8, 24, -8)
        e(0, -16, 6, 3, '#a8783a', ink, 1.4)
      } else if (key === 'plant32') {
        e(0, 12, 19, 13, '#4f9a4a', '#2f6a3a', 1.5)
        e(-4, 6, 12, 7, '#7cc46a')
        leaf(6, 2, 0.6, 0.9, '#9bd88a')
      } else if (key === 'stub') {
        line('#6a8a3a', 3, -4, 18, -2, 8)
        line('#6a8a3a', 3, 4, 18, 3, 10)
        e(0, 20, 9, 4, '#5a4a3a66')
      } else if (key === 'dust') {
        e(0, 0, 14, 10, '#f3e4c088')
        e(-8, 2, 7, 6, '#f8ecd088')
        e(9, -2, 6, 5, '#f8ecd088')
      } else if (key === 'piece') {
        leaf(0, 0, 0.7, 1.2, '#6fb95a')
      } else if (key.startsWith('tool')) tool(+key.slice(4))
      else if (key === 'wheel') {
        // A wheel drawn apart from the pushed tools, so the renderer can turn it as the cart rolls.
        e(0, 0, 15, 15, '#4a4d49', ink, 2.2)
        for (let j = 0; j < 2; j++) at(0, 0, 1, () => line('#c9ccc6', 3, -11, 0, 11, 0), (j * Math.PI) / 2)
        e(0, 0, 4.5, 4.5, '#e3b23a', ink, 1.4)
      } else if (key.startsWith('cutring')) {
        // The reach of the harvest tool, drawn on the ground while cutting, in the tool's colour.
        const col = ['#c87c45', '#9ea6ab', '#d9823a', '#e35a4a', '#e3b23a'][+key.slice(7)] || '#e3b23a'
        e(0, 0, 40, 40, col + '22', col + 'cc', 3.5)
        e(0, 0, 33, 33, '', '#ffffff55', 1.5)
      } else if (key === 'petal') petal(0, 0, 7)
      else if (key === 'pink') petal(0, 0, 7, '#ffb3c6', 5)
      else if (key === 'spark') {
        poly('#fffbd2', '', 0, 0, -10, 3, -3, 9, 0, 3, 2, 0, 10, -3, 2, -10, 0, -3, -3)
      } else if (key === 'fly') {
        e(0, 0, 4, 4, '#fff39a')
        e(0, 0, 11, 11, '#fff39a44')
      } else if (key.startsWith('wild')) at(0, 4, 1.25, () => wildflower(+key.slice(4)))
      else if (key === 'mush') at(0, 6, 1.3, mushroom)
      else if (key === 'fly0' || key === 'fly1') at(0, 0, 1.4, () => butterfly(key === 'fly0'))
      else if (key === 'apple') at(0, 0, 1.3, apple)
      else if (key === 'chest' || key === 'chestopen') at(0, 6, 1.4, () => chest(key === 'chestopen'))
      else if (key === 'blanket') at(0, 0, 0.9, blanket)
      else if (key === 'bike0' || key === 'bike1') at(0, 22, 1.25, () => bike(key === 'bike1' ? 1 : 0))
      else if (key === 'pony0' || key === 'pony1') at(-4, 30, 1.0, () => pony(key === 'pony1' ? 1 : 0))
      else if (key === 'rain') {
        line('#5a7a9a55', 3.5, -4, -20, 4, 20)
        line('#eef8ffdd', 2, -4, -20, 4, 20)
      }
      else if (key === 'lampglow') {
        e(0, 0, 40, 40, '#ffd98a22')
        e(0, 0, 26, 26, '#ffe6a033')
        e(0, 0, 12, 12, '#fff2c055')
      } else if (key === 'blade') {
        line('#6fae4a', 2.4, -2, 14, -1, -2, 3, -14)
        line('#8cc85a', 2, 3, 14, 4, 0, 8, -10)
      } else if (key === 'gbird') {
        e(0, 2, 8, 6, '#8a6a4a', ink, 1.4)
        e(7, -3, 4.5, 4, '#8a6a4a', ink, 1.4)
        poly('#e8a83a', '', 0, 11, -3, 15, -2, 11, -1)
        e(8, -4, 1, 1, ink)
        line('#8a6a4a', 1.5, -8, 2, -13, -1)
      } else if (key === 'cow') cow(-4, 4, 1.2)
      else if (key === 'sheep') sheep(-2, 6, 1.3)
      else if (key === 'duck') duck(-4, 6, 1.1)
      else if (key === 'bird') {
        line('#3a3a3a', 3, -12, -2, -5, -8, 0, -2, 5, -8, 12, -2)
      } else if (key === 'ripple') {
        e(0, 0, 22, 9, '', '#ffffff66', 2.5)
      } else if (key === 'steam') {
        e(0, 0, 14, 10, '#ffffff77')
      } else if (key === 'point') {
        poly('#ffb32b', white, 3, -13, -7, 13, -7, 0, 9)
      } else if (key === 'arrow') {
        poly('#ff9a2b', white, 3, -16, -8, 6, -8, 6, -18, 20, 0, 6, 18, 6, 8, -16, 8)
      } else if (key === 'dirty') {
        e(0, 0, 20, 11, white, ink)
        for (let i = -1; i <= 1; i++) e(i * 7, i * 3, 3, 2, wood)
        line(ink, 3, -11, 8, 6, -5)
      } else if (key === 'mess') {
        e(0, 2, 18, 10, '#d9b9a6', ink, 1.6)
        for (const [a, d] of [
          [-8, -2],
          [6, 0],
          [0, -8],
        ])
          e(a, d, 5, 3, '#a08070', ink, 1)
      } else if (key === 'heart') {
        c.beginPath()
        c.moveTo(0, 12)
        c.bezierCurveTo(-18, -2, -10, -16, 0, -6)
        c.bezierCurveTo(10, -16, 18, -2, 0, 12)
        paint('#ff6b8a', '#b03a55', 2)
      } else if (key === 'dots') {
        for (const a of [-10, 0, 10]) e(a, 0, 3.5, 3.5, '#7a6a5a')
      } else if (key === 'bang') {
        b(-3, -14, 6, 16, 3, '#e8503a')
        e(0, 8, 3.5, 3.5, '#e8503a')
      } else if (key === 'ask') {
        label('?', 0, 0, 30, '#7a6a5a', 900)
      } else if (key === 'bubble') {
        e(0, -4, 22, 17, white, ink, 2)
        poly(white, ink, 2, -6, 8, 0, 18, 6, 8)
        b(-14, 1, 28, 10, 4, white)
      } else if (key === 'ring' || key === 'glow') {
        e(0, 0, 40, 21, key === 'ring' ? '#fff7d038' : '#ffffac88', key === 'ring' ? '#fff5c6' : '#fffef8', 3.2)
        if (key === 'glow') e(0, 0, 35, 17, '', '#e39824', 2)
      } else if (key === 'pad') {
        e(0, 0, 40, 21, '#ffd87a55', '#e9a93a', 3)
      } else if (key === 'badge') {
        e(0, 0, 20, 20, '#2f8a5b', white, 3)
        line(white, 4, -9, 0, -3, 7, 10, -7)
      } else if (key === 'crowd') {
        at(-8, 6, 0.5, () => head(2))
        at(8, 6, 0.5, () => head(5))
        at(0, -2, 0.56, () => head(1))
      } else if (key === 'drip') {
        e(0, 2, 6, 8, '#5fb9e0', '#2f6a8a', 1.5)
      } else if (key === 'junction') {
        // Sorter junction box: a little hut with a sorting arrow on each side.
        b(-18, -6, 36, 26, 5, '#5a7a9a', ink, 2.2)
        b(-20, -12, 40, 9, 3, '#8fb3c9', ink, 1.6)
        e(0, 6, 8, 8, '#fff6d9', ink, 1.6)
        poly('#e35a4a', '', 0, -4, 2, 4, 2, 0, 10)
        for (const d of [-1, 1]) line('#fff6d9', 2.2, d * 10, 6, d * 16, 6 - d * 0)
      } else if (key === 'cart') {
        // The free dock hand's little handcart.
        b(-16, -10, 30, 16, 3, '#c98a4a', ink, 2)
        line('#8a5a36', 1.8, -12, -2, 10, -2)
        line('#8a5a3a', 3.5, 14, -10, 24, -22)
        for (const a of [-9, 7]) {
          e(a, 9, 6, 6, '#4a4d49', ink, 1.8)
          e(a, 9, 2, 2, '#b9bcb6')
        }
      } else item(Number(key))
    },
    1.45,
  )
}
// A belt segment tile (horizontal) and a rail post.
export function beltTile(vertical: boolean) {
  return canvas(
    60,
    44,
    () => {
      c.translate(30, 22)
      if (vertical) c.rotate(Math.PI / 2)
      b(-30, -11, 60, 22, 4, '#4a4d49', ink, 2)
      for (let j = -24; j <= 24; j += 12) b(j - 2, -8, 4, 16, 1, '#8a8d88')
      line('#b9bcb6', 1.5, -28, -9, 28, -9)
    },
    1.6,
  )
}
export function railTile() {
  return canvas(
    60,
    44,
    () => {
      c.translate(30, 22)
      line('#5a4a3a', 3, -30, -8, 30, -8)
      line('#8a7a6a', 1.5, -30, -5, 30, -5)
    },
    1.6,
  )
}
export function tag(text: string, highlight = false, progress = -1) {
  const w = Math.max(50, [...text].reduce((z, v) => z + (v.charCodeAt(0) > 255 ? 18 : 11), 0) + 24)
  return canvas(
    w + 6,
    44,
    () => {
      b(3, 6, w, 31, 15, '#67340942')
      b(3, 2, w, 31, 15, highlight ? '#215b48' : '#fff6d9', highlight ? '#fff4bd' : '#825338', 2)
      label(text, w / 2 + 3, 17, 17, highlight ? '#fff6ce' : '#503d2e')
      if (progress >= 0) {
        b(5, 32, w - 4, 9, 4, ink)
        b(7, 34, Math.max(1, (w - 8) * progress), 5, 2, '#fbd249')
      }
    },
    1.6,
  )
}
export function banner(text: string) {
  const w = Math.max(120, [...text].reduce((z, v) => z + (v.charCodeAt(0) > 255 ? 30 : 17), 0) + 70)
  return canvas(
    w + 20,
    90,
    () => {
      b(10, 20, w, 58, 24, '#215b48ee', '#fff4bd', 4)
      label(text, w / 2 + 10, 49, 28, '#fff6ce')
      petal(26, 49, 11, '#ffd865')
      petal(w - 6, 49, 11, '#ffd865')
    },
    1.6,
  )
}
export { lantern as lanternSprite }

// ---------------------------------------------------------------------------
// The town (1.18.0): buildings the player places, road tiles that join their neighbours, the build
// grid, and the ground of the town square. Every building is drawn on a canvas anchored at the middle
// of its footprint's front edge; `r` is its turn (0 front, 1 door on the left, 2 mirrored, 3 door on
// the right) and `lit` its night look (windows aglow).
const townWalls = ['#fff1c0', '#ffd9d0', '#d8ecff', '#e8f4d0', '#fbe0b8', '#f4e0f0']
const townRoofs = ['#cd5436', '#4f86a8', '#6a9a4a', '#a65a8a', '#d9a23a', '#5f6f8b']
function windowPane(x: number, y: number, w: number, h: number, lit: boolean) {
  b(x, y, w, h, 3, lit ? '#ffd56a' : '#6a9fb0', '#5a3d2e', 2)
  line(lit ? '#fff4c0' : '#dff6ff', 1.6, x + w / 2, y + 2, x + w / 2, y + h - 2)
  if (lit) e(x + w / 2, y + h / 2, w * 0.9, h * 0.8, '#ffd56a22')
}
// A gable end seen from the front: the house turned sideways, its door on one side.
function gableHouse(w: number, tall: number, wall: string, roof: string, door: number, lit: boolean, floors = 1) {
  const half = w / 2
  b(-half, -tall, w, tall, 3, wall, '#7a4a35', 3)
  poly(roof, '#5f3327', 3, -half - 10, -tall + 4, 0, -tall - half * 0.75, half + 10, -tall + 4)
  for (let j = 0; j < 3; j++) line('#00000018', 2, -half + 10 + j * 6, -tall + 2 - j * 8, half - 10 - j * 6, -tall + 2 - j * 8)
  windowPane(-9, -tall - half * 0.35, 18, 16, lit)
  for (let f = 0; f < floors; f++) windowPane(door < 0 ? 6 : -30, -36 - f * 44, 22, 22, lit)
  // The door, on the side it faces.
  b(door * (half - 22) - 11, -38, 22, 38, [8, 8, 0, 0], '#8a5a3a', ink, 2)
  e(door * (half - 22) + (door < 0 ? 6 : -6), -18, 2.4, 2.4, '#ffdc67')
}
export function townBuilding(k: string, r: number, w: number, h: number, lit = false, seed = 0) {
  const W = w * X + 90,
    H = h * Y + 250
  return canvas(W, H, () => {
    c.translate(W / 2, H - 12)
    const wall = townWalls[seed % townWalls.length],
      roof = townRoofs[(seed * 7 + 3) % townRoofs.length]
    // The plot: a soft patch of trodden ground under the whole footprint.
    b(-(w * X) / 2 + 4, -h * Y + 6, w * X - 8, h * Y - 8, 12, '#8a6a3a1c')
    if (r === 2 || r === 3) c.scale(-1, 1)
    const side = r % 2 === 1
    const front = -10 // the front wall stands a little back from the footprint's edge
    c.translate(0, front)
    if (k === 'cottage') {
      if (side) gableHouse(78, 62, wall, roof, -1, lit)
      else {
        at(0, 0, 0.76, () => cottage(0, 0, 1, roof, wall))
        if (lit) for (const a of [10, 30]) e(a * 0.76 + 4, -24, 10, 9, '#ffd56a88')
      }
    } else if (k === 'townhouse') {
      if (side) gableHouse(92, 104, wall, roof, -1, lit, 2)
      else {
        at(0, 0, 1.38, () => townhouse(0, 0, 1, wall, roof))
        if (lit)
          for (let j = 0; j < 2; j++) for (const a of [-40, -8, 24]) b((a + 1) * 1.38, (-107 + j * 46) * 1.38, 16 * 1.38, 24 * 1.38, 3, '#ffd56acc')
      }
    } else if (k === 'apartment') {
      // Three storeys with balconies and flower boxes, a water tank on the flat roof.
      const bw = side ? 108 : 160,
        half = bw / 2,
        tall = 172
      b(-half, -tall, bw, tall, 4, wall, '#6a4a3a', 3)
      b(-half - 6, -tall - 10, bw + 12, 14, 3, roof, '#4a2a22', 2.5)
      b(half - 40, -tall - 40, 26, 30, 4, '#a8b8c0', ink, 2)
      for (let f = 0; f < 3; f++) {
        const y = -40 - f * 48
        for (let a = -half + 14; a < half - 24; a += 34) {
          windowPane(a, y - 26, 20, 24, lit && (a + f * 13 + seed) % 3 !== 0)
          if (f > 0) {
            b(a - 4, y - 2, 28, 6, 2, '#d8d0c0', '#6a4a3a', 1.5)
            daisy(a + 4, y - 6, 4, f % 2 ? '#ff9fb0' : white)
          }
        }
      }
      b(-14, -40, 28, 40, [8, 8, 0, 0], '#6d3f2c', ink, 2)
      b(-20, -46, 40, 8, 2, roof, ink, 1.5)
    } else if (k === 'bakery' || k === 'florist' || k === 'homeware' || k === 'sweets') {
      // A shop house: the shopfront with an awning and a sign, a display counter and a till in front.
      const bw = w * X - 18,
        half = bw / 2
      const awn = k === 'bakery' ? '#e9883b' : k === 'florist' ? '#4f9a6a' : k === 'homeware' ? '#5f8fb0' : '#e86a9a',
        body = k === 'bakery' ? '#fbe0b8' : k === 'florist' ? '#e8f4d0' : k === 'homeware' ? '#e4ecf4' : '#fde4ee'
      b(-half, -150, bw, 150, 4, body, '#7a4a35', 3)
      poly(k === 'bakery' ? '#b8584a' : '#4f6f8b', '#4a2a22', 3, -half - 12, -146, -half + 20, -190, half - 20, -190, half + 12, -146)
      windowPane(-half + 22, -128, 30, 26, lit)
      windowPane(half - 52, -128, 30, 26, lit)
      // Sign board with the shop's mark.
      b(-46, -186, 92, 28, 6, '#fff4d8', ink, 2.5)
      if (k === 'bakery') {
        e(-14, -172, 14, 8, '#d89a4a', ink, 1.6)
        for (const a of [-20, -14, -8]) line('#a86a2a', 1.5, a, -178, a + 3, -167)
        e(16, -172, 9, 7, '#e86a5a', ink, 1.4)
      } else if (k === 'homeware') {
        // A cup and a ball of yarn.
        b(-26, -182, 18, 18, [2, 2, 6, 6], '#8fc8b8', ink, 1.4)
        e(16, -172, 10, 10, '#e86a7a', ink, 1.4)
        for (const a of [-4, 0, 4]) line('#c84a5a', 1.2, 16 + a - 6, -180, 16 + a + 6, -164)
      } else if (k === 'sweets') {
        // A lollipop and a cup of milk tea.
        line('#a86a3a', 2, -16, -160, -16, -172)
        e(-16, -177, 9, 9, '#ff9fb0', ink, 1.4)
        e(-16, -177, 4, 4, '#fff4f8')
        b(8, -184, 16, 22, [2, 2, 6, 6], '#e8c890', ink, 1.4)
        line('#6a4a2a', 2, 18, -190, 14, -178)
      } else {
        for (const [a, col] of [[-18, '#ff8fb0'], [0, '#ffd166'], [18, '#ffffff']] as [number, string][]) daisy(a, -172, 7, col)
      }
      // Striped awning.
      for (let j = 0; j < 10; j++) {
        const x = -half - 6 + (j * (bw + 12)) / 10
        b(x, -96, (bw + 12) / 10, 22, [0, 0, 6, 6], j % 2 ? white : awn, ink, 1.4)
      }
      // Display counter (left) and till desk (right); goods on the counter.
      b(-half + 6, -54, bw * 0.55, 44, 5, '#c98a4a', ink, 2.5)
      b(-half + 2, -60, bw * 0.55 + 8, 12, 4, '#f4d9a8', ink, 2)
      b(half - bw * 0.32 - 4, -52, bw * 0.32, 42, 5, '#a86a3a', ink, 2.5)
      b(half - bw * 0.22, -74, 30, 20, 4, '#6a9a8a', ink, 2)
      e(half - bw * 0.22 + 15, -76, 5, 3, '#ffd56a')
      if (k === 'florist') for (const a of [-half - 14, half + 6]) at(a + 4, 0, 1.2, () => [daisy(0, -18, 6, '#ff8fb0'), b(-8, -12, 16, 12, 3, '#d0703a', ink, 1.5)])
      if (lit) e(0, -40, half, 30, '#ffd56a22')
    } else if (k === 'flowerbed') {
      b(-26, -18, 52, 18, 4, '#b8763a', ink, 2)
      b(-24, -24, 48, 10, 4, '#7a5a3a')
      for (let j = 0; j < 5; j++) daisy(-20 + j * 10, -30 - (j % 2) * 6, 6, ['#ff8fb0', '#ffd166', white, '#c6a0ff', '#ff9f6a'][(j + seed) % 5])
    } else if (k === 'bench') {
      if (side) {
        b(-8, -30, 16, 30, 3, '#c87c45', ink, 2)
        b(-10, -44, 6, 20, 2, '#a8643a', ink, 1.5)
      } else {
        b(-26, -22, 52, 8, 3, '#c87c45', ink, 2)
        b(-26, -38, 52, 8, 3, '#d89050', ink, 2)
        for (const a of [-22, 18]) b(a, -16, 5, 16, 1, '#7a4a2a', ink, 1.2)
      }
    } else if (k === 'lamp') {
      b(-3, -86, 6, 86, 2, '#4a4a5a', ink, 1.5)
      b(-12, -100, 24, 18, 5, lit ? '#ffe08a' : '#f4f0d8', ink, 2)
      poly('#4a4a5a', ink, 1.5, -14, -100, 0, -110, 14, -100)
      if (lit) e(0, -90, 44, 40, '#ffd56a33')
    } else if (k === 'fountain') {
      e(0, -18, 50, 22, '#c8c0b0', ink, 2.5)
      e(0, -22, 42, 16, '#7fc8e0')
      b(-6, -64, 12, 44, 3, '#d8d0c0', ink, 2)
      e(0, -64, 16, 6, '#c8c0b0', ink, 2)
      for (const a of [-1, 1]) line('#cfefff', 3, 0, -68, a * 18, -40)
      line('#cfefff', 3, 0, -68, 0, -86)
      for (const a of [-24, -8, 10, 26]) e(a, -24, 4, 2, '#ffffffaa')
    } else if (k === 'park') {
      const bw = w * X - 14,
        bh = h * Y - 12
      b(-bw / 2, -bh, bw, bh, 18, '#8ccc6a', '#5f9a4a', 2.5)
      e(0, -bh / 2, bw * 0.32, bh * 0.22, '#e6d6b4')
      for (let j = 0; j < 10; j++) daisy(-bw / 2 + 12 + ((j * 37) % (bw - 24)), -10 - ((j * 23) % (bh - 20)), 5, j % 2 ? '#ffb3c6' : white)
      tree(side ? -14 : -bw / 4, -bh * 0.55, 0.62, greens, false)
      tree(side ? 18 : bw / 4, -bh * 0.35, 0.5, pinks, true)
      b(-18, -16, 36, 6, 2, '#c87c45', ink, 1.5)
    } else if (k === 'bandstand') {
      const bw = (side ? h : w) * X - 30
      e(0, -8, bw / 2 + 6, 16, '#c8b090', ink, 2)
      for (const a of [-1, -0.35, 0.35, 1]) b(a * (bw / 2 - 8) - 4, -96, 8, 88, 2, white, ink, 1.5)
      poly('#c8584a', ink, 3, -bw / 2 - 12, -94, 0, -140, bw / 2 + 12, -94)
      b(-bw / 2 - 8, -98, bw + 16, 10, 3, '#e8d8b8', ink, 2)
      if (lit) for (const a of [-bw / 3, 0, bw / 3]) e(a, -88, 6, 6, '#ffd56a')
    } else {
      b(-30, -40, 60, 40, 4, wall, ink, 2)
    }
  })
}
// A building site (1.19.0): scaffolding of poles and planks over the footprint, a little sign.
export function townSite(w: number, h: number) {
  const W = w * X + 90,
    H = h * Y + 250
  return canvas(W, H, () => {
    c.translate(W / 2, H - 12)
    const bw = w * X - 20,
      half = bw / 2
    b(-half, -h * Y + 8, bw, h * Y - 10, 8, '#b8946a44')
    const tall = 60 + h * 22
    for (const a of [-half, -half / 3, half / 3, half]) b(a - 4, -tall - 10, 8, tall, 2, '#c89a5a', ink, 1.5)
    for (const y of [-tall * 0.35, -tall * 0.75]) b(-half - 6, y - 4, bw + 12, 9, 2, '#e0b878', ink, 1.5)
    line('#a87a4a', 3, -half, -10, half, -tall)
    b(half - 30, -28, 34, 26, 4, '#fff4d8', ink, 2)
    poly('#ffb43a', ink, 1.5, half - 13, -24, half - 22, -8, half - 4, -8)
    e(-half / 2, -8, 14, 6, '#d8c090', ink, 1.5)
  })
}
// Litter on a road (1.19.0): a few fallen leaves and a paper wrapper.
export function litter(seed: number) {
  return canvas(60, 40, () => {
    c.translate(30, 22)
    const r = rng(seed * 7 + 1)
    for (let j = 0; j < 3; j++) leaf(-16 + r() * 32, -6 + r() * 12, r() * 3, 0.9, j % 2 ? '#c88a3a' : '#d8a84a')
    b(-4 + r() * 8, -4, 12, 8, 2, '#f4f4f0', '#a8a8a0', 1)
  })
}
// A ring showing how far a decoration's happiness reaches (in tiles).
export function reachRing(reach: number) {
  return canvas(reach * 2 * X + 8, reach * 2 * Y + 8, () => {
    c.translate(reach * X + 4, reach * Y + 4)
    e(0, 0, reach * X, reach * Y, '#ffe08a22', '#ffb43a', 3)
  })
}
// A road cell: packed cobbles that run out towards each neighbour (bits: 1 up, 2 right, 4 down, 8 left).
export function roadTile(mask: number) {
  return canvas(X + 8, Y + 8, () => {
    c.translate(4 + X / 2, 4 + Y / 2)
    const col = '#e6d6b4',
      edge = '#c4ae86'
    const arm = (dx: number, dy: number) => b(dx > 0 ? 0 : dx < 0 ? -X / 2 - 3 : -X / 2 + 8, dy > 0 ? 0 : dy < 0 ? -Y / 2 - 3 : -Y / 2 + 7, dx ? X / 2 + 3 : X - 16, dy ? Y / 2 + 3 : Y - 14, 0, col)
    b(-X / 2 + 6, -Y / 2 + 5, X - 12, Y - 10, 12, col, edge, 2)
    if (mask & 1) arm(0, -1)
    if (mask & 2) arm(1, 0)
    if (mask & 4) arm(0, 1)
    if (mask & 8) arm(-1, 0)
    const r = rng(mask * 13 + 5)
    for (let j = 0; j < 7; j++) e(-X / 2 + 10 + r() * (X - 20), -Y / 2 + 8 + r() * (Y - 16), 4 + r() * 3, 2.5 + r() * 1.5, j % 2 ? '#d8c6a0' : '#f2e6c8', '#c4ae8666', 0.8)
  })
}
// The build grid over the area the town may use, and a footprint cell for placing (ok or not).
export function townGrid(cols: number, rows: number) {
  return canvas(cols * X, rows * Y, () => {
    for (let x = 0; x <= cols; x++) line('#ffffff55', 1.2, x * X, 0, x * X, rows * Y)
    for (let y = 0; y <= rows; y++) line('#ffffff55', 1.2, 0, y * Y, cols * X, y * Y)
  })
}
// A road cell the coins do not stretch to (1.22.0): amber.
export function footPoor() {
  return canvas(X, Y, () => {
    b(2, 2, X - 4, Y - 4, 6, '#ffb84a77', '#d8841a', 2.5)
  })
}
export function footCell(ok: boolean) {
  return canvas(X, Y, () => {
    b(2, 2, X - 4, Y - 4, 6, ok ? '#5fd27a66' : '#ff6b5a77', ok ? '#2f9a4a' : '#c8382a', 2.5)
  })
}
// The town square and the meadow around the town (1.18.0).
function townGround(random: () => number, W: number, pal: Palette) {
  // Cobbled square by the pier (the cells of SQUARE), with a little fountain-less well and a board.
  for (const [x, y] of SQUARE) {
    b(x * X + 1, y * Y + 1, X - 2, Y - 2, 6, '#ddd0b4', '#c4b28e', 1.5)
    for (let j = 0; j < 3; j++) e(x * X + 12 + random() * 36, y * Y + 10 + random() * 22, 6, 3.5, j % 2 ? '#cfc0a0' : '#ece2c8')
  }
  // Notice board with the town's name.
  b(3.2 * X, 9.0 * Y, 8, 46, 2, wood, ink)
  b(4.6 * X, 9.0 * Y, 8, 46, 2, wood, ink)
  b(3.0 * X, 8.0 * Y, 1.9 * X, 34, 6, '#fff4d8', ink, 2.5)
  label(t('map.9'), 3.95 * X, 8.0 * Y + 17, 16)
  // Pier at the bottom.
  const pierX = 300
  for (let j = 0; j < 14; j++) b(pierX + j * 12, 571, 12, 111, 2, j % 2 ? '#cd8849' : '#db9950', '#ae6d3e', 1)
  for (const a of [pierX + 2, pierX + 158])
    for (const y of [582, 666]) {
      b(a - 6, y - 11, 12, 23, 2, wood, ink)
      e(a, y - 11, 7, 4, honey, ink)
    }
  // Trees along the top and down both ends; wildflowers along the shore.
  const n = Math.floor((W - 120) / 51)
  for (let j = 0; j < n; j++) tree(88 + j * 51, 80 + random() * 30, 0.75 + random() * 0.6, j % 6 === 2 ? pal.blossom : pal.trees, j % 6 === 2)
  for (let j = 0; j < 7; j++) tree(W - 60, 160 + j * 60, 0.83, pal.trees)
  for (let i = 0; i < W / 22; i++) {
    const x = 60 + random() * (W - 120),
      y = 612 + random() * 26
    petal(x, y, 4 + random() * 2, i % 3 ? white : i % 2 ? '#ffb3c6' : '#ffe9a0', 6)
  }
}
// The big drag handle above a building being placed (four arrows on a white disc).
export function dragHandle() {
  return canvas(96, 96, () => {
    c.translate(48, 48)
    e(0, 0, 40, 40, '#ffffffee', '#2f9a4a', 4)
    for (let k = 0; k < 4; k++)
      at(0, 0, 1, () => {
        poly('#2f9a4a', '', 0, 12, -7, 26, 0, 12, 7)
        line('#2f9a4a', 5, 4, 0, 14, 0)
      }, (k * Math.PI) / 2)
  })
}
// A strip of the town's roads baked into one picture (1.19.0): cells x0..x1 of every row, each tile joined
// to its neighbours (`isRoad`). Roads change only when the player builds, so the renderer draws a few of
// these instead of one image per cell.
const roadTiles = new Map<number, HTMLCanvasElement>()
// Which neighbours a road cell joins (up 1, right 2, down 4, left 8).
export const roadMask = (x: number, y: number, isRoad: (x: number, y: number) => boolean) =>
  (isRoad(x, y - 1) ? 1 : 0) | (isRoad(x + 1, y) ? 2 : 0) | (isRoad(x, y + 1) ? 4 : 0) | (isRoad(x - 1, y) ? 8 : 0)
const tileOf = (mask: number) => {
  if (!roadTiles.has(mask)) roadTiles.set(mask, roadTile(mask))
  return roadTiles.get(mask)!
}
// (Tiles are drawn row by row, left to right, so a strip painted again in parts comes out the same.)
const byRow = (a: [number, number], b: [number, number]) => a[1] - b[1] || a[0] - b[0]
export function roadStrip(x0: number, x1: number, rows: number, isRoad: (x: number, y: number) => boolean, cells: [number, number][]) {
  return canvas((x1 - x0) * X + 8, rows * Y + 8, () => {
    for (const [x, y] of [...cells].sort(byRow)) c.drawImage(tileOf(roadMask(x, y, isRoad)), (x - x0) * X, y * Y)
  })
}
// Paint a strip again around some changed cells only (1.22.0): each cell's 3×3 neighbourhood is cleared
// and every road tile that reaches into it is drawn again, clipped to it, in the strip's order.
export function roadPatch(cv: HTMLCanvasElement, x0: number, x1: number, isRoad: (x: number, y: number) => boolean, changed: [number, number][]) {
  const g = cv.getContext('2d')!
  for (const [cx, cy] of changed) {
    const ax = Math.max(x0, cx - 1),
      bx = Math.min(x1 - 1, cx + 1)
    if (ax > bx) continue
    const left = (ax - x0) * X,
      top = (cy - 1) * Y,
      w = (bx - ax + 1) * X + (bx === x1 - 1 ? 8 : 0),
      h = 3 * Y
    g.save()
    g.beginPath()
    g.rect(left, top, w, h)
    g.clip()
    g.clearRect(left, top, w, h)
    const tiles: [number, number][] = []
    for (let y = cy - 2; y <= cy + 1; y++) for (let x = Math.max(x0, ax - 1); x <= bx; x++) if (isRoad(x, y) && y >= 0) tiles.push([x, y])
    for (const [x, y] of tiles.sort(byRow)) if (isRoad(x, y)) g.drawImage(tileOf(roadMask(x, y, isRoad)), (x - x0) * X, y * Y)
    g.restore()
  }
}
// A building no road joins to the square yet (1.22.0): a round sign with a bit of road and a red "!".
export function noRoadIcon() {
  return canvas(72, 72, () => {
    c.translate(36, 36)
    e(0, 2, 30, 30, '#00000022')
    e(0, 0, 29, 29, '#fffdf4', '#e0533f', 4)
    b(-17, -4, 34, 14, 5, '#e6d6b4', '#c4ae86', 2)
    for (const x of [-9, 1, 10]) e(x, 3, 3, 2, '#d8c6a0')
    e(15, -15, 11, 11, '#e0533f', '#ffffff', 2.5)
    b(13.4, -22, 3.4, 9, 1.5, '#ffffff')
    e(15.1, -9.6, 1.9, 1.9, '#ffffff')
  })
}
// The board the residents' wishes are pinned to (1.19.0): a wooden frame with a sheet of paper.
export function noteBoard(rows: number) {
  const h = 46 + rows * 37
  return canvas(200, h + 12, () => {
    b(4, 4, 192, h, 10, '#c87c45', ink, 3)
    b(14, 14, 172, h - 20, 6, '#fff8e0', '#d8b888', 1.5)
    for (const a of [30, 170]) e(a, 18, 5, 5, '#e9603b', ink, 1.2)
  })
}
// 守护田园's ground (1.20.0): the meadow, three dirt paths from the west edge to the field, the golden
// pumpkin field with its storehouse, woods along the top, a fence at the bottom and the pier.
function guardGround(random: () => number, W: number, pal: Palette) {
  for (const pts of PATHS) {
    const way = smooth(pts.map((p) => [p.x * X, p.y * Y]))
    for (const [w, col] of [
      [30, '#c89a5a'],
      [26, '#dcb070'],
      [21, '#e8c890'],
    ] as [number, string][])
      for (const [x, y] of way) e(x, y, w * 1.15, w * 0.8, col)
    for (const [x, y] of way.filter((_, k) => k % 9 === 0)) e(x + random() * 16 - 8, y + random() * 10 - 5, 3, 2, '#b8884a')
  }
  // The field: rows of pumpkins on dark soil, and the red storehouse behind.
  const fx = FIELD_X * X
  b(fx, 4 * Y, W - fx - 40, 9.4 * Y, 24, '#8a5a3a', '#6a4a2a', 3)
  for (let y = 4.6; y < 13; y += 1.1)
    for (let x = FIELD_X + 0.8; x < W / X - 1.4; x += 1.3) {
      line('#5f8a3a', 2, x * X - 10, y * Y + 8, x * X + 14, y * Y + 4)
      at(x * X, y * Y, 1.3 + random() * 0.4, () => item(62))
    }
  // Storehouse.
  at(68.5 * X, 4.4 * Y, 1, () => {
    b(-70, -110, 140, 110, 4, '#c8483a', ink, 3)
    poly('#8a3a2a', ink, 3, -84, -106, 0, -162, 84, -106)
    b(-26, -70, 52, 70, [20, 20, 0, 0], '#a8382a', ink, 2.5)
    line('#ffffffaa', 3, -26, -70, 26, 0)
    line('#ffffffaa', 3, 26, -70, -26, 0)
  })
  // Woods (top left), a low fence (bottom left), wildflowers.
  for (let j = 0; j < 9; j++) tree(60 + j * 70 + random() * 20, 110 + (j % 3) * 18, 0.8 + random() * 0.4, pal.trees)
  const n = Math.floor((W - 120) / 51)
  for (let j = 0; j < n; j++) tree(88 + j * 51, 70 + random() * 24, 0.7 + random() * 0.5, j % 5 === 2 ? pal.blossom : pal.trees)
  for (let x = 40; x < FIELD_X * X - 60; x += 120) fence(x, 612, 4)
  for (let i = 0; i < W / 16; i++) {
    const x = 60 + random() * (FIELD_X * X - 120),
      y = 170 + random() * 440
    if (PATHS.some((pts) => pts.some((p) => Math.abs(p.x * X - x) < 50 && Math.abs(p.y * Y - y) < 40))) continue
    petal(x, y, 3 + random() * 2, i % 3 ? white : i % 2 ? '#ffd166' : '#ffb3c6', 6)
  }
  // Pier at the bottom.
  const pierX = 300
  for (let j = 0; j < 14; j++) b(pierX + j * 12, 571, 12, 111, 2, j % 2 ? '#cd8849' : '#db9950', '#ae6d3e', 1)
}
// The defenses (1.20.0), anchored at the middle of the footprint's front edge.
export function guardPiece(k: string, w: number, h: number, lv = 1) {
  const W = w * X + 60,
    H = h * Y + 150
  return canvas(W, H, () => {
    c.translate(W / 2, H - 10)
    e(0, -6, (w * X) / 2 - 6, 10, '#5a4a3a30')
    if (k === 'scarecrow') {
      b(-3, -96, 6, 92, 2, '#a8783a', ink, 1.5)
      b(-34, -78, 68, 6, 2, '#a8783a', ink, 1.5)
      poly('#e86a5a', ink, 2, -22, -80, 22, -80, 18, -48, -18, -48)
      for (const a of [-34, 34]) for (let j = 0; j < 3; j++) line('#e8c86a', 2, a, -76, a + (a < 0 ? -6 : 6), -70 + j * 4)
      e(0, -94, 13, 13, '#f4d8a8', ink, 2)
      e(-4, -96, 1.8, 1.8, ink)
      e(4, -96, 1.8, 1.8, ink)
      e(0, -104, 24, 6, '#e8c86a', ink, 1.6)
      b(-12, -118, 24, 14, [8, 8, 2, 2], '#e8c86a', ink, 1.6)
      // (A scarf, from level 2: it looks more alive.)
      if (lv > 1) {
        b(-16, -54, 32, 7, 3, '#5aa0d8', ink, 1.4)
        b(6, -52, 7, 16, 2, '#5aa0d8', ink, 1.2)
      }
    } else if (k === 'sprinkler') {
      e(0, -8, 18, 7, '#8a8a8a', ink, 1.5)
      b(-4, -40, 8, 34, 2, '#5a8ab0', ink, 1.5)
      e(0, -42, 9, 5, '#7aaad0', ink, 1.5)
      for (const a of [-1, 1]) line('#cfefff', 2.5, 0, -44, a * 20, -58)
    } else if (k === 'dog') {
      // A kennel with a red roof (the dog itself runs about, drawn by the renderer).
      b(-40, -54, 80, 50, 4, '#d8a86a', ink, 2.5)
      poly('#c8483a', ink, 2.5, -48, -50, 0, -86, 48, -50)
      b(-16, -40, 32, 36, [14, 14, 0, 0], '#5a3a2a', ink, 2)
      e(0, -2, 22, 6, '#e8e0d0', ink, 1.5)
      if (lv > 1) e(22, -10, 9, 5, '#f0a060', ink, 1.2)
    } else if (k === 'cat') {
      // A round basket with a cushion (the cat itself pounces about, drawn by the renderer).
      e(0, -14, 26, 14, '#c89a5a', ink, 2.2)
      for (let j = -2; j <= 2; j++) line('#a8783a', 1.5, j * 9, -24, j * 9 + 3, -4)
      e(0, -22, 20, 6, '#e87a8a', ink, 1.6)
      if (lv > 1) e(16, -26, 6, 4, '#d8d8e0', ink, 1.2)
    } else if (k === 'hive') {
      // A white bee box on legs; bees about it.
      for (const a of [-14, 14]) line(ink, 2.5, a, -16, a, -2)
      b(-20, -56, 40, 40, 4, '#f4ecd8', ink, 2.2)
      for (const y of [-44, -32]) line('#c8b890', 1.5, -18, y, 18, y)
      b(-24, -62, 48, 8, 3, '#d8a050', ink, 2)
      b(-6, -24, 12, 5, 2, '#5a3a2a')
      for (const [x, y] of [[-26, -70], [22, -76], [30, -58]]) {
        e(x, y, 4, 3, '#ffd166', ink, 1)
        line(ink, 1.2, x - 1, y - 3, x - 1, y + 3)
      }
    } else if (k === 'net') {
      // A net trap on the path: two pegs and a loose net between them, a little bell.
      for (const a of [-22, 22]) b(a - 3, -30, 6, 28, 2, '#a8783a', ink, 1.4)
      for (let j = 0; j < 5; j++) line('#7a6a5a', 1.2, -20 + j * 10, -28, -14 + j * 8, -6)
      for (let j = 0; j < 3; j++) line('#7a6a5a', 1.2, -20, -26 + j * 9, 20, -26 + j * 9)
      e(0, -32, 4, 4, '#ffd166', ink, 1.2)
    } else if (k === 'chime') {
      // A post with a little roof and hanging chimes (clay cups from level 2).
      b(-3, -100, 6, 98, 2, '#a8783a', ink, 1.5)
      poly('#5aa0a0', ink, 2, -24, -96, 0, -112, 24, -96)
      for (const a of [-14, -4, 6, 16]) {
        line(ink, 1, a, -96, a, -80 - (a % 3) * 3)
        if (lv > 1) b(a - 4, -82 - (a % 3) * 3, 8, 9, [1, 1, 4, 4], '#d88a6a', ink, 1)
        else b(a - 2, -82 - (a % 3) * 3, 4, 14, 1, '#c8d8e0', ink, 1)
      }
    }
    // Level stars under the defense (level 2 and 3).
    for (let j = 1; j < lv; j++) {
      const x = (j - lv / 2) * 16
      poly('#ffd166', ink, 1.2, x, -13, x + 3, -7, x + 9, -6, x + 4, -2, x + 6, 4, x, 1, x - 6, 4, x - 4, -2, x - 9, -6, x - 3, -7)
    }
  })
}
// A pest or the watchdog, two frames each (legs or wings), facing right.
export function critter(k: string, frame: number) {
  return canvas(80, 70, () => {
    c.translate(40, 60)
    e(0, 0, 16, 5, '#00000022')
    if (k === 'rabbit') {
      const up = frame ? -4 : 0
      e(0, -14 + up, 15, 11, '#e8e0d8', ink, 2)
      e(12, -22 + up, 9, 8, '#f4f0ea', ink, 2)
      for (const a of [8, 14]) e(a, -36 + up, 3.5, 10, '#f4f0ea', ink, 1.6)
      e(16, -23 + up, 1.6, 1.6, ink)
      e(-14, -14 + up, 5, 5, '#ffffff', ink, 1.2)
    } else if (k === 'crow') {
      const wing = frame ? -14 : 4
      e(0, -26, 14, 9, '#3a3a4a', ink, 2)
      e(13, -30, 7, 6, '#3a3a4a', ink, 2)
      poly('#f0a830', ink, 1.2, 19, -31, 27, -29, 19, -27)
      e(15, -32, 1.6, 1.6, '#ffffff')
      poly('#4a4a5a', ink, 2, -6, -28, 6, -28, -4, -28 + wing - 10)
      poly('#2a2a3a', ink, 1.5, -12, -24, -22, -20, -14, -28)
    } else if (k === 'dog') {
      const leg = frame ? 3 : -3
      e(0, -16, 18, 10, '#c88a4a', ink, 2)
      e(16, -24, 10, 9, '#d89a5a', ink, 2)
      e(20, -16, 5, 4, '#e8c08a', ink, 1.2)
      e(23, -18, 2, 2, ink)
      e(18, -27, 1.6, 1.6, ink)
      poly('#8a5a2a', ink, 1.5, 10, -30, 14, -40, 16, -30)
      for (const a of [-10, 8]) line(ink, 3, a, -8, a + leg, 0)
      line('#c88a4a', 3, -18, -18, -26, -26)
    } else if (k === 'cat') {
      const leg = frame ? 3 : -3
      e(0, -14, 15, 8, '#f0a050', ink, 2)
      e(14, -22, 9, 8, '#f4b060', ink, 2)
      poly('#f0a050', ink, 1.4, 8, -27, 10, -36, 14, -28)
      poly('#f0a050', ink, 1.4, 15, -28, 20, -35, 21, -26)
      e(17, -23, 1.5, 1.5, ink)
      for (const a of [-9, 7]) line(ink, 2.5, a, -7, a + leg, 0)
      line('#f0a050', 3, -14, -16, -22, -30 + frame * 4)
      for (const a of [-6, 0]) line('#c87a30', 1.5, a, -21, a + 2, -9)
    } else if (k === 'mouse') {
      const up = frame ? -2 : 0
      e(0, -8 + up, 10, 6, '#a8a0a0', ink, 1.6)
      e(9, -10 + up, 5, 4.5, '#b8b0b0', ink, 1.6)
      e(7, -15 + up, 3.5, 3.5, '#e8b8c0', ink, 1.2)
      e(12, -11 + up, 1.2, 1.2, ink)
      line('#c89890', 1.5, -10, -7 + up, -20, -12 + up)
    } else if (k === 'mole') {
      // Mostly a moving mound of earth; now and then a little nose and paws pop out.
      e(0, -6, 20, 9, '#8a6a4a', ink, 2)
      for (const [x, y] of [[-10, -9], [4, -12], [12, -6]]) e(x, y, 3, 2, '#6a4a2a')
      if (frame) {
        e(8, -16, 8, 7, '#5a4a5a', ink, 1.6)
        e(14, -16, 3, 2.5, '#e8a0b0', ink, 1)
        for (const a of [2, 12]) e(a, -9, 3, 2, '#e8b0b8', ink, 1)
      }
    }
  })
}
