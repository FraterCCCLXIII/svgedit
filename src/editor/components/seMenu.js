/* globals svgEditor */
import 'elix/define/MenuItem.js'
import './sePlainMenuButton.js'

const template = document.createElement('template')
template.innerHTML = `
  <style>
  :host {
    padding: 0;
    display: inline-flex;
    align-items: center;
  }
  elix-menu-button::part(menu) {
    background-color: hsl(var(--surface-2)) !important;
    color: hsl(var(--text-primary));
    border: 1px solid hsl(var(--border-subtle));
    border-radius: var(--radius-sm);
  }
  elix-menu-button::part(popup-toggle) {
    padding: 0 !important;
    border: 0 !important;
    background: transparent !important;
    box-shadow: none !important;
    min-width: 0 !important;
  }
  elix-menu-button::part(popup-toggle):hover {
    background: hsl(var(--surface-3)) !important;
    border-radius: var(--radius-sm);
  }
  :host ::slotted([current]){
    background-color: hsl(var(--accent-primary) / 0.18) !important;
    color: hsl(var(--text-primary));
  }
  :host ::slotted(*){
    padding: 0.25em 1.25em 0.25em 0.25em !important;
    margin: 2px;
  }
  </style>

  <elix-menu-button id="MenuButton" aria-label="Main Menu">
    <slot></slot>
  </elix-menu-button>

`
/**
 * @class SeMenu
 */
export class SeMenu extends HTMLElement {
  /**
    * @function constructor
    */
  constructor () {
    super()
    // create the shadowDom and insert the template
    this._shadowRoot = this.attachShadow({ mode: 'open' })
    this._shadowRoot.append(template.content.cloneNode(true))
    this.$menu = this._shadowRoot.querySelector('elix-menu-button')
    this.$label = this.$menu.shadowRoot.querySelector('#popupToggle').shadowRoot
    this.imgPath = svgEditor.configObj.curConfig.imgPath
  }

  /**
   * @function observedAttributes
   * @returns {any} observed
   */
  static get observedAttributes () {
    return ['label', 'src']
  }

  /**
   * @function attributeChangedCallback
   * @param {string} name
   * @param {string} oldValue
   * @param {string} newValue
   * @returns {void}
   */
  attributeChangedCallback (name, oldValue, newValue) {
    if (oldValue === newValue) return
    switch (name) {
      case 'src':
        {
          const oldImage = this.$label.querySelector('img[data-se-menu-icon="true"]')
          if (oldImage) oldImage.remove()
          const image = new Image()
        image.src = this.imgPath + '/' + newValue
          image.width = 16
          image.height = 16
        image.alt = 'logo'
          image.setAttribute('data-se-menu-icon', 'true')
        this.$label.prepend(image)
        }
        break
      case 'label':
        {
          const oldLabel = this.$label.querySelector('span[data-se-menu-label="true"]')
          if (oldLabel) oldLabel.remove()
          if (newValue) {
            const label = document.createElement('span')
            label.textContent = newValue
            label.setAttribute('data-se-menu-label', 'true')
            this.$label.prepend(label)
          }
        }
        break
      default:
        console.error(`unknown attribute: ${name}`)
        break
    }
  }

  /**
   * @function get
   * @returns {any}
   */
  get label () {
    return this.getAttribute('label')
  }

  /**
   * @function set
   * @returns {void}
   */
  set label (value) {
    this.setAttribute('label', value)
  }

  /**
   * @function get
   * @returns {any}
   */
  get src () {
    return this.getAttribute('src')
  }

  /**
   * @function set
   * @returns {void}
   */
  set src (value) {
    this.setAttribute('src', value)
  }
}

// Register
customElements.define('se-menu', SeMenu)
