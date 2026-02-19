import SvgCanvas from '@svgedit/svgcanvas'
import LayersPanelHtml from './LayersPanel.html'

const { $id, $click } = SvgCanvas

/**
 *
 */
class LayersPanel {
  /**
   * @param {PlainObject} editor
   */
  constructor (editor) {
    this.updateContextPanel = editor.topPanel.updateContextPanel.bind(editor.topPanel)
    this.editor = editor
    this.inspectorWidth = 264
  }

  /**
   * @param {PlainObject} e event
   * @returns {void}
   */
  lmenuFunc (e) {
    const action = e?.detail?.trigger
    switch (action) {
      case 'dupe':
        this.cloneLayer()
        break
      case 'delete':
        this.deleteLayer()
        break
      case 'merge_down':
        this.mergeLayer()
        break
      case 'merge_all':
        this.editor.svgCanvas.mergeAllLayers()
        this.updateContextPanel()
        this.populateLayers()
        break
    }
  }

  /**
   * @returns {void}
   */
  init () {
    const template = document.createElement('template')
    const { i18next } = this.editor

    template.innerHTML = LayersPanelHtml
    this.editor.$svgEditor.append(template.content.cloneNode(true))
    this.$sidePanels = this.editor.$svgEditor.querySelector('#sidepanels')
    this.initInspectorTabIcons()
    this.initInspectorResizer()
    // layer menu added to DOM
    const menuMore = document.createElement('se-cmenu-layers')
    menuMore.setAttribute('id', 'se-cmenu-layers-more')
    menuMore.value = 'layer_moreopts'
    menuMore.setAttribute('leftclick', true)
    this.editor.$container.append(menuMore)
    menuMore.init(i18next)
    const menuLayerBox = document.createElement('se-cmenu-layers')
    menuLayerBox.setAttribute('id', 'se-cmenu-layers-list')
    menuLayerBox.value = 'layerlist'
    menuLayerBox.setAttribute('leftclick', false)
    this.editor.$container.append(menuLayerBox)
    menuLayerBox.init(i18next)
    $click($id('layer_new'), this.newLayer.bind(this))
    $click($id('layer_delete'), this.deleteLayer.bind(this))
    $click($id('layer_up'), () => this.moveLayer.bind(this)(-1))
    $click($id('layer_down'), () => this.moveLayer.bind(this)(1))
    $click($id('layer_rename'), this.layerRename.bind(this))
    $click($id('layer_merge_down'), this.mergeLayer.bind(this))
    $click($id('layer_merge_all'), () => {
      this.editor.svgCanvas.mergeAllLayers()
      this.updateContextPanel()
      this.populateLayers()
    })
    $id('se-cmenu-layers-more').addEventListener('change', this.lmenuFunc.bind(this))
    $id('se-cmenu-layers-list').addEventListener('change', (e) => { this.lmenuFunc(e) })
    this.initInspectorTabs()
    this.initInspectorSections()
    this.migrateBottomControls()
    this.toggleSidePanel(this.editor.configObj.curConfig.showlayers)
  }

  /**
   * Move legacy bottom-bar controls into left rail and inspector slots.
   * @returns {void}
   */
  migrateBottomControls () {
    const move = (controlId, slotId) => {
      const control = $id(controlId)
      const slot = $id(slotId)
      if (!control || !slot) return
      slot.append(control)
    }

    move('zoom', 'tool-wrapper')
    move('fill_color', 'inspector_fill_slot')
    move('stroke_color', 'inspector_stroke_slot')
    move('stroke_width', 'inspector_stroke_slot')
    move('stroke_style', 'inspector_stroke_slot')
    move('stroke_linejoin', 'inspector_stroke_slot')
    move('stroke_linecap', 'inspector_stroke_slot')
    move('opacity', 'inspector_opacity_slot')
    move('palette', 'inspector_palette_slot')

    const toolsBottom = $id('tools_bottom')
    if (toolsBottom && toolsBottom.childElementCount === 0) {
      toolsBottom.classList.add('is-empty')
    }
    this.editor.leftPanel.bindFillStrokeSwitcher()
  }

  initInspectorResizer () {
    const resizeHandle = this.$sidePanels?.querySelector('#sidepanel_resize_handle')
    if (!resizeHandle) return
    const root = this.editor.$svgEditor
    const MIN_WIDTH = 220
    const MAX_WIDTH = 540
    const applyWidth = (value) => {
      const nextWidth = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, value))
      this.inspectorWidth = nextWidth
      root.style.setProperty('--inspector-width', `${nextWidth}px`)
    }
    applyWidth(this.inspectorWidth)

    let isResizing = false
    const onPointerMove = (event) => {
      if (!isResizing) return
      const width = window.innerWidth - event.clientX
      applyWidth(width)
    }
    const stopResizing = () => {
      if (!isResizing) return
      isResizing = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', stopResizing)
    }
    resizeHandle.addEventListener('pointerdown', (event) => {
      if (!this.editor.$svgEditor.classList.contains('open')) return
      isResizing = true
      document.body.style.cursor = 'ew-resize'
      document.body.style.userSelect = 'none'
      resizeHandle.setPointerCapture?.(event.pointerId)
      window.addEventListener('pointermove', onPointerMove)
      window.addEventListener('pointerup', stopResizing)
    })
  }

  initInspectorTabIcons () {
    const iconHolders = Array.from(this.$sidePanels?.querySelectorAll('.inspector-tab-icon[data-icon]') || [])
    if (!iconHolders.length) return
    iconHolders.forEach((holder) => {
      const iconName = holder.getAttribute('data-icon')
      holder.replaceChildren()
      const icon = this.createInspectorTabIcon(iconName)
      if (icon) holder.append(icon)
    })
  }

  createInspectorTabIcon (iconName) {
    const svgNs = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(svgNs, 'svg')
    const attrs = {
      width: '13',
      height: '13',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    }
    Object.entries(attrs).forEach(([key, value]) => svg.setAttribute(key, value))
    const appendNode = (tagName, nodeAttrs) => {
      const node = document.createElementNS(svgNs, tagName)
      Object.entries(nodeAttrs).forEach(([key, value]) => node.setAttribute(key, value))
      svg.append(node)
    }

    if (iconName === 'properties') {
      appendNode('path', {
        d: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z'
      })
      appendNode('circle', {
        cx: '12',
        cy: '12',
        r: '3'
      })
      return svg
    }

    if (iconName === 'appearance') {
      const lines = [
        { x1: '4', x2: '4', y1: '21', y2: '14' },
        { x1: '4', x2: '4', y1: '10', y2: '3' },
        { x1: '12', x2: '12', y1: '21', y2: '12' },
        { x1: '12', x2: '12', y1: '8', y2: '3' },
        { x1: '20', x2: '20', y1: '21', y2: '16' },
        { x1: '20', x2: '20', y1: '12', y2: '3' },
        { x1: '2', x2: '6', y1: '14', y2: '14' },
        { x1: '10', x2: '14', y1: '8', y2: '8' },
        { x1: '18', x2: '22', y1: '16', y2: '16' }
      ]
      lines.forEach((line) => appendNode('line', line))
      return svg
    }

    if (iconName === 'layers') {
      appendNode('path', { d: 'm12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z' })
      appendNode('path', { d: 'm22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65' })
      appendNode('path', { d: 'm22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65' })
      return svg
    }

    return null
  }

  initInspectorTabs () {
    const tabList = this.$sidePanels?.querySelector('#inspector_tablist') || this.$sidePanels?.querySelector('[role="tablist"]')
    if (!tabList) return
    const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'))
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        this.setActiveInspectorTab(tab.id)
      })
    })
    this.setActiveInspectorTab('tab-properties')
  }

  setActiveInspectorTab (activeTabId) {
    const tabs = Array.from(this.$sidePanels?.querySelectorAll('[role="tab"]') || [])
    tabs.forEach((tab) => {
      const isActive = tab.id === activeTabId
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false')
      tab.classList.toggle('is-active', isActive)
      const panelId = tab.getAttribute('aria-controls')
      if (!panelId) return
      const panel = $id(panelId)
      if (!panel) return
      panel.classList.toggle('is-hidden', !isActive)
    })
  }

  initInspectorSections () {
    const sectionTriggers = Array.from(this.$sidePanels?.querySelectorAll('#panel-properties [data-section-toggle]') || [])
    sectionTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const section = trigger.closest('.inspector-section')
        const body = section?.querySelector('[data-section-body]')
        if (!body) return
        const isExpanded = trigger.getAttribute('aria-expanded') === 'true'
        trigger.setAttribute('aria-expanded', isExpanded ? 'false' : 'true')
        body.classList.toggle('is-collapsed', isExpanded)
      })
    })
  }

  toggleSidePanel (displayFlag) {
    if (displayFlag === undefined) {
      this.editor.$svgEditor.classList.toggle('open')
    } else if (displayFlag) {
      this.editor.$svgEditor.classList.add('open')
    } else {
      this.editor.$svgEditor.classList.remove('open')
    }
    this.editor.$svgEditor.style.setProperty('--inspector-width', `${this.inspectorWidth}px`)
    document.dispatchEvent(new CustomEvent('inspectorToggled', {
      detail: {
        open: this.editor.$svgEditor.classList.contains('open')
      }
    }))
  }

  /**
   * @returns {void}
   */
  newLayer () {
    let uniqName
    let i = this.editor.svgCanvas.getCurrentDrawing().getNumLayers()
    do {
      uniqName = this.editor.i18next.t('layers.layer') + ' ' + ++i
    } while (this.editor.svgCanvas.getCurrentDrawing().hasLayer(uniqName))

    const newName = prompt(
      this.editor.i18next.t('notification.enterUniqueLayerName'),
      uniqName
    )
    if (!newName) {
      return
    }
    if (this.editor.svgCanvas.getCurrentDrawing().hasLayer(newName)) {
      alert(this.editor.i18next.t('notification.dupeLayerName'))
      return
    }
    this.editor.svgCanvas.createLayer(newName)
    this.updateContextPanel()
    this.populateLayers()
  }

  /**
   *
   * @returns {void}
   */
  deleteLayer () {
    if (this.editor.svgCanvas.deleteCurrentLayer()) {
      this.updateContextPanel()
      this.populateLayers()
      // This matches what this.editor.svgCanvas does
      // TODO: make this behavior less brittle (svg-editor should get which
      // layer is selected from the canvas and then select that one in the UI)
      const elements = document.querySelectorAll('#layerlist tr.layer')
      Array.prototype.forEach.call(elements, function (el) {
        el.classList.remove('layersel')
      })
      document.querySelector('#layerlist tr.layer').classList.add('layersel')
    }
  }

  /**
   *
   * @returns {void}
   */
  cloneLayer () {
    const name =
      this.editor.svgCanvas.getCurrentDrawing().getCurrentLayerName() + ' copy'

    const newName = prompt(
      this.editor.i18next.t('notification.enterUniqueLayerName'),
      name
    )
    if (!newName) {
      return
    }
    if (this.editor.svgCanvas.getCurrentDrawing().hasLayer(newName)) {
      alert(this.editor.i18next.t('notification.dupeLayerName'))
      return
    }
    this.editor.svgCanvas.cloneLayer(newName)
    this.updateContextPanel()
    this.populateLayers()
  }

  index (el) {
    if (!el) return -1
    return Array.from(document.querySelector('#layerlist tbody').children).indexOf(el)
  }

  /**
   *
   * @returns {void}
   */
  mergeLayer () {
    if (
      (this.index(document.querySelector('#layerlist tr.layersel')) - 1) ===
      this.editor.svgCanvas.getCurrentDrawing().getNumLayers() - 1
    ) {
      return
    }
    this.editor.svgCanvas.mergeLayer()
    this.updateContextPanel()
    this.populateLayers()
  }

  /**
   * @param {Integer} pos
   * @returns {void}
   */
  moveLayer (pos) {
    const curPos = this.editor.svgCanvas.indexCurrentLayer()
    if (curPos !== -1) {
      this.editor.svgCanvas.setCurrentLayerPosition(curPos - pos)
      this.populateLayers()
    }
  }

  /**
   * @returns {void}
   */
  layerRename () {
    const ele = document.querySelector('#layerlist tr.layersel td.layername')
    const oldName = (ele) ? ele.textContent : ''
    const newName = prompt(this.editor.i18next.t('notification.enterNewLayerName'), '')
    if (!newName) {
      return
    }
    if (
      oldName === newName ||
      this.editor.svgCanvas.getCurrentDrawing().hasLayer(newName)
    ) {
      alert(this.editor.i18next.t('notification.layerHasThatName'))
      return
    }
    this.editor.svgCanvas.renameCurrentLayer(newName)
    this.populateLayers()
  }

  /**
   * This function highlights the layer passed in (by fading out the other layers).
   * If no layer is passed in, this function restores the other layers.
   * @param {string} [layerNameToHighlight]
   * @returns {void}
   */
  toggleHighlightLayer (layerNameToHighlight) {
    let i
    const curNames = []
    const numLayers = this.editor.svgCanvas.getCurrentDrawing().getNumLayers()
    for (i = 0; i < numLayers; i++) {
      curNames[i] = this.editor.svgCanvas.getCurrentDrawing().getLayerName(i)
    }

    if (layerNameToHighlight) {
      curNames.forEach((curName) => {
        if (curName !== layerNameToHighlight) {
          this.editor.svgCanvas
            .getCurrentDrawing()
            .setLayerOpacity(curName, 0.5)
        }
      })
    } else {
      curNames.forEach((curName) => {
        this.editor.svgCanvas.getCurrentDrawing().setLayerOpacity(curName, 1.0)
      })
    }
  }

  /**
   * @returns {void}
   */
  populateLayers () {
    this.editor.svgCanvas.clearSelection()
    const self = this
    const layerlist = $id('layerlist').querySelector('tbody')
    while (layerlist.firstChild) { layerlist.removeChild(layerlist.firstChild) }

    $id('selLayerNames').setAttribute('options', '')
    const drawing = this.editor.svgCanvas.getCurrentDrawing()
    const currentLayerName = drawing.getCurrentLayerName()
    let layer = this.editor.svgCanvas.getCurrentDrawing().getNumLayers()
    // we get the layers in the reverse z-order (the layer rendered on top is listed first)
    let values = ''
    let text = ''
    while (layer--) {
      const name = drawing.getLayerName(layer)
      const layerTr = document.createElement('tr')
      layerTr.className = (name === currentLayerName) ? 'layer layersel' : 'layer'
      const layerVis = document.createElement('td')
      layerVis.className = (!drawing.getLayerVisibility(name)) ? 'layerinvis layervis' : 'layervis'

      // fix the eye icon lost at right layers
      const _eye = document.createElement('img')
      _eye.src = './images/eye.svg'
      _eye.style.width = '14px'
      _eye.style.width = '14px'
      layerVis.appendChild(_eye)

      const layerName = document.createElement('td')
      layerName.className = 'layername'
      layerName.textContent = name
      layerTr.appendChild(layerVis)
      layerTr.appendChild(layerName)
      layerlist.appendChild(layerTr)
      values = (values) ? values + '::' + name : name
      text = (text) ? text + ',' + name : name
    }
    $id('selLayerNames').setAttribute('options', text)
    $id('selLayerNames').setAttribute('values', values)
    const layerCount = $id('layer_count')
    if (layerCount) {
      layerCount.textContent = `${drawing.getNumLayers()} layers`
    }
    // handle selection of layer
    const nelements = $id('layerlist').querySelectorAll('td.layername')
    Array.from(nelements).forEach(function (element) {
      element.addEventListener('mouseup', function (evt) {
        const trElements = $id('layerlist').querySelectorAll('tr.layer')
        Array.from(trElements).forEach(function (element) {
          element.classList.remove('layersel')
        })
        evt.currentTarget.parentNode.classList.add('layersel')
        self.editor.svgCanvas.setCurrentLayer(evt.currentTarget.textContent)
        // run extension when different layer is selected from listener
        self.editor.svgCanvas.runExtensions(
          'layersChanged'
        )
        evt.preventDefault()
      })
      element.addEventListener('mouseup', (evt) => {
        self.toggleHighlightLayer(evt.currentTarget.textContent)
      })
      element.addEventListener('mouseout', (_evt) => {
        self.toggleHighlightLayer()
      })
    })
    const elements = $id('layerlist').querySelectorAll('td.layervis')
    Array.from(elements).forEach(function (element) {
      $click(element, function (evt) {
        const ele = evt.currentTarget.parentNode.querySelector('td.layername')
        const name = (ele) ? ele.textContent : ''
        const vis = evt.currentTarget.classList.contains('layerinvis')
        self.editor.svgCanvas.setLayerVisibility(name, vis)
        evt.currentTarget.classList.toggle('layerinvis')
        // run extension if layer visibility is changed from listener
        self.editor.svgCanvas.runExtensions(
          'layerVisChanged'
        )
      })
    })

    // if there were too few rows, let's add a few to make it not so lonely
    let num = 5 - $id('layerlist').querySelectorAll('tr.layer').length
    while (num-- > 0) {
      // Keep list height stable without inline presentation styles.
      const tlayer = document.createElement('tr')
      tlayer.className = 'layer-placeholder'
      const visCell = document.createElement('td')
      visCell.textContent = '\u00A0'
      const nameCell = document.createElement('td')
      nameCell.textContent = '\u00A0'
      tlayer.append(visCell, nameCell)
      layerlist.append(tlayer)
    }
    // run extension when layer panel is populated
    self.editor.svgCanvas.runExtensions(
      'layersChanged'
    )
  }
}

export default LayersPanel
