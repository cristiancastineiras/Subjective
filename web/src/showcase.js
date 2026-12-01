/**
 * The "try them here" examples of the home page: real components, loaded when you scroll near them.
 */
import { defineCheckbox } from '@sub/core/checkbox'
import { defineDatePicker } from '@sub/core/date-picker'
import { defineForm } from '@sub/core/form'
import { defineInput } from '@sub/core/input'
import { defineModal } from '@sub/core/modal'
import { defineProgress } from '@sub/core/progress'
import { defineRate } from '@sub/core/rate'
import { defineSegmented } from '@sub/core/segmented'
import { defineSelect } from '@sub/core/select'
import { defineSlider } from '@sub/core/slider'
import { defineSwitch } from '@sub/core/switch'

export function startShowcase(section) {
  defineForm()
  defineInput()
  defineSelect()
  defineCheckbox()
  defineProgress()
  defineModal()
  defineDatePicker()
  defineRate()
  defineSlider()
  defineSegmented()
  defineSwitch()

  // Density for every example at once: one attribute on their container.
  const grid = section.querySelector('[data-showcase-grid]')
  const density = section.querySelector('[data-showcase-density]')
  density?.addEventListener('change', () => {
    if (density.value === 'compact') grid.setAttribute('density', 'compact')
    else grid.removeAttribute('density')
  })

  // The form: <sub-form> blocks an invalid submit (and says why); a valid one is only a demo, nothing is sent.
  const form = section.querySelector('[data-showcase-form]')
  const sent = section.querySelector('[data-showcase-sent]')
  form?.addEventListener('submit', (event) => {
    if (event.defaultPrevented) return
    event.preventDefault()
    sent.hidden = false
  })
  form?.addEventListener('reset', () => {
    sent.hidden = true
  })

  // The dialog's buttons close it; focus goes back to its opener by itself.
  section.addEventListener('click', (event) => {
    const button = event.target.closest?.('[data-close]')
    button?.closest('sub-modal')?.close(button.dataset.close)
  })
}
