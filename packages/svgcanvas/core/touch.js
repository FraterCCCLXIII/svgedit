// http://ross.posterous.com/2008/08/19/iphone-touch-events-in-javascript/
let pinchDistance = null
let pinchInProgress = false

const resetPinchState = () => {
  pinchDistance = null
  pinchInProgress = false
}

const getTouchDistance = (touchA, touchB) => {
  const dx = touchA.clientX - touchB.clientX
  const dy = touchA.clientY - touchB.clientY
  return Math.hypot(dx, dy)
}

/**
 *
 * @param {Event} ev
 * @returns {void}
 */
const touchHandler = (ev) => {
  const { touches, changedTouches } = ev

  if ((touches?.length ?? 0) === 2) {
    ev.preventDefault()
    pinchInProgress = true
    const [touchA, touchB] = touches
    const nextDistance = getTouchDistance(touchA, touchB)

    if (ev.type === 'touchstart' || pinchDistance === null) {
      pinchDistance = nextDistance
      return
    }

    if (ev.type === 'touchmove') {
      const distanceDelta = nextDistance - pinchDistance
      if (Math.abs(distanceDelta) < 2) {
        return
      }
      const midpointX = (touchA.clientX + touchB.clientX) / 2
      const midpointY = (touchA.clientY + touchB.clientY) / 2
      const zoomOut = distanceDelta < 0
      const wheelEvent = new WheelEvent('wheel', {
        bubbles: true,
        cancelable: true,
        clientX: midpointX,
        clientY: midpointY,
        ctrlKey: true,
        deltaY: zoomOut ? 100 : -100
      })
      const canvasTarget = document.getElementById('svgcanvas') || touchA.target
      canvasTarget.dispatchEvent(wheelEvent)
      pinchDistance = nextDistance
    }
    return
  }

  if ((touches?.length ?? 0) < 2 && (ev.type === 'touchend' || ev.type === 'touchcancel')) {
    if (pinchInProgress) {
      resetPinchState()
      return
    }
  }

  ev.preventDefault()
  const first = changedTouches[0]

  let type = ''
  switch (ev.type) {
    case 'touchstart': type = 'mousedown'; break
    case 'touchmove': type = 'mousemove'; break
    case 'touchend': type = 'mouseup'; break
    default: return
  }

  const { screenX, screenY, clientX, clientY } = first
  const simulatedEvent = new MouseEvent(type, {
    // Event interface
    bubbles: true,
    cancelable: true,
    // UIEvent interface
    view: window,
    detail: 1, // click count
    // MouseEvent interface (customized)
    screenX,
    screenY,
    clientX,
    clientY,
    // MouseEvent interface (defaults) - these could be removed
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    metaKey: false,
    button: 0, // main button (usually left)
    relatedTarget: null
  })
  if (changedTouches.length < 2) {
    first.target.dispatchEvent(simulatedEvent)
  }
}

export const init = (svgCanvas) => {
  svgCanvas.svgroot.addEventListener('touchstart', touchHandler)
  svgCanvas.svgroot.addEventListener('touchmove', touchHandler)
  svgCanvas.svgroot.addEventListener('touchend', touchHandler)
  svgCanvas.svgroot.addEventListener('touchcancel', touchHandler)
}
