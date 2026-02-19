import rulersTemplate from './templates/rulersTemplate.html'
import SvgCanvas from '@svgedit/svgcanvas'

const { $id, getTypeMap } = SvgCanvas

/**
 *
 */
class Rulers {
  /**
   * @type {Module}
  */
  constructor (editor) {
    // Make [1,2,5] array
    this.rulerIntervals = []
    for (let i = 0.1; i < 1e5; i *= 10) {
      this.rulerIntervals.push(i)
      this.rulerIntervals.push(2 * i)
      this.rulerIntervals.push(5 * i)
    }
    this.svgCanvas = editor.svgCanvas
    this.editor = editor
    // add rulers component to the DOM
    const template = document.createElement('template')
    template.innerHTML = rulersTemplate
    this.editor.$svgEditor.append(template.content.cloneNode(true))
    const { $id } = SvgCanvas
    this.rulerX = $id('ruler_x')
    this.rulerY = $id('ruler_y')
    this.rulerCorner = $id('ruler_corner')
    this.rulerXTrack = $id('ruler_x_track')
    this.rulerYTrack = $id('ruler_y_track')
  }

  display (on) {
    if (on) {
      this.rulerX.style.removeProperty('display')
      this.rulerY.style.removeProperty('display')
      this.rulerCorner.style.removeProperty('display')
    } else {
      this.rulerX.style.display = 'none'
      this.rulerY.style.display = 'none'
      this.rulerCorner.style.display = 'none'
    }
  }

  /**
   * @type {Module}
  */
  manageScroll () {
    const { scrollLeft, scrollTop } = this.editor.workarea
    if (this.rulerXTrack) {
      this.rulerXTrack.style.transform = `translateX(${-scrollLeft}px)`
    }
    if (this.rulerYTrack) {
      this.rulerYTrack.style.transform = `translateY(${-scrollTop}px)`
    }
    // Keep legacy properties in sync for compatibility with older ruler DOM/CSS.
    if (this.rulerX) this.rulerX.scrollLeft = scrollLeft
    if (this.rulerY) this.rulerY.scrollTop = scrollTop
  }

  /**
   *
   * @param {HTMLDivElement} [scanvas]
   * @param {Float} [zoom]
   * @returns {void}
   */
  updateRulers (scanvas, zoom) {
    if (!zoom) { zoom = this.svgCanvas.getZoom() }
    if (!scanvas) { scanvas = document.getElementById('svgcanvas') }

    let d; let i
    const contentElem = this.svgCanvas.getSvgContent()
    const units = getTypeMap()
    const unit = units[this.editor.configObj.curConfig.baseUnit] // 1 = 1px
    const createTick = (isX, position, major = false) => {
      const tick = document.createElement('span')
      tick.className = `ruler-tick ${major ? 'ruler-tick-major' : 'ruler-tick-minor'}`
      if (isX) {
        tick.style.left = `${position}px`
        tick.style.height = `${major ? 15 : 2 + (position % 2 ? 5 : 3)}px`
      } else {
        tick.style.top = `${position}px`
        tick.style.width = `${major ? 15 : 2 + (position % 2 ? 5 : 3)}px`
      }
      return tick
    }
    const createLabel = (isX, label, position) => {
      const labelEl = document.createElement('span')
      labelEl.className = 'ruler-label'
      labelEl.textContent = String(label)
      if (isX) {
        labelEl.style.left = `${position + 2}px`
      } else {
        labelEl.style.top = `${position + 12}px`
      }
      return labelEl
    }

    // draw x ruler then y ruler
    for (d = 0; d < 2; d++) {
      const isX = (d === 0)
      const dim = isX ? 'x' : 'y'
      const lentype = isX ? 'width' : 'height'
      const contentDim = Number(contentElem.getAttribute(dim))
      const track = isX ? this.rulerXTrack : this.rulerYTrack
      if (!track) continue

      let rulerLen
      if (lentype === 'width') {
        rulerLen = parseFloat(getComputedStyle(scanvas, null).width.replace('px', ''))
      } else if (lentype === 'height') {
        rulerLen = parseFloat(getComputedStyle(scanvas, null).height.replace('px', ''))
      }
      const totalLen = rulerLen
      track.style[lentype] = `${totalLen}px`
      track.textContent = ''
      const fragment = document.createDocumentFragment()

      const uMulti = unit * zoom

      // Calculate the main number interval
      const rawM = 50 / uMulti
      let multi = 1
      let num
      for (i = 0; i < this.rulerIntervals.length; i++) {
        num = this.rulerIntervals[i]
        multi = num
        if (rawM <= num) {
          break
        }
      }

      const bigInt = multi * uMulti

      let rulerD = ((contentDim / uMulti) % multi) * uMulti
      let labelPos = rulerD - bigInt

      while (rulerD < totalLen) {
        labelPos += bigInt
        const curD = Math.round(rulerD) + 0.5
        fragment.append(createTick(isX, curD, true))

        num = (labelPos - contentDim) / uMulti
        let label
        if (multi >= 1) {
          label = Math.round(num)
        } else {
          const decs = String(multi).split('.')[1].length
          label = num.toFixed(decs)
        }

        // Change 1000s to Ks
        if (label !== 0 && label !== 1000 && label % 1000 === 0) {
          label = (label / 1000) + 'K'
        }
        fragment.append(createLabel(isX, label, rulerD))

        const part = bigInt / 10
        // draw the small intervals
        for (i = 1; i < 10; i++) {
          const subD = Math.round(rulerD + part * i) + 0.5
          if (subD >= totalLen) continue
          fragment.append(createTick(isX, subD, false))
        }
        rulerD += bigInt
      }
      track.append(fragment)
    }
    this.manageScroll()
  }
}

export default Rulers
