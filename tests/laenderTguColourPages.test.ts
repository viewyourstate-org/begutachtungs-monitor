import { describe, expect, it } from 'vitest'
import { hueOf } from '../server/utils/laender/landTguColourPages'

/*
 * The fills the survey of Tirol's, Vorarlberg's and the Steiermark's
 * Textgegenüberstellungen saw (03.12.2026), each in the hue class a reader
 * tells them apart by.
 */
describe('hueOf', () => {
  it.each([
    ['#b5082e', 'red'],
    ['#c00000', 'red'],
    ['#ff0000', 'red'],
    ['#2e97d3', 'blue'],
    ['#376e96', 'blue'],
    ['#0000ff', 'blue'],
    ['#548dd4', 'blue'],
    ['#95b3d7', 'blue'],
    ['#4bacc6', 'blue'],
    ['#00b050', 'green'],
    ['#92d050', 'green'],
    ['#8064a2', 'other'],
  ] as const)('classes %s as %s', (fill, hue) => {
    expect(hueOf(fill)).toBe(hue)
  })

  it('gives black, the greys and an unread fill no hue', () => {
    for (const fill of ['#000000', '#7f7f7f', '#595959', '#ffffff', '#303228', 'rgb(1,2,3)']) expect(hueOf(fill)).toBeNull()
  })

  it('keeps the grey line at a spread of 40', () => {
    expect(hueOf('#000028')).toBeNull()
    expect(hueOf('#000029')).toBe('blue')
  })
})
