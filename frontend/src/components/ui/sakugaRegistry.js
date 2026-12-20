// Register all 30 MIT-licensed Sakuga VFX web components from finktheartist/sakuga-vfx
// with shared v2 engine initialized once via button.js and aligned to our forest/parchment/sakura theme.
import '../../vendor/sakuga-vfx/button.js';
import '../../vendor/sakuga-vfx/slider.js';
import '../../vendor/sakuga-vfx/dialog.js';
import '../../vendor/sakuga-vfx/toast.js';
import '../../vendor/sakuga-vfx/accordion.js';
import '../../vendor/sakuga-vfx/agent-status.js';
import '../../vendor/sakuga-vfx/checkbox.js';
import '../../vendor/sakuga-vfx/command.js';
import '../../vendor/sakuga-vfx/composer.js';
import '../../vendor/sakuga-vfx/copy.js';
import '../../vendor/sakuga-vfx/dial.js';
import '../../vendor/sakuga-vfx/dropzone.js';
import '../../vendor/sakuga-vfx/hold-button.js';
import '../../vendor/sakuga-vfx/input.js';
import '../../vendor/sakuga-vfx/notify-stack.js';
import '../../vendor/sakuga-vfx/otp.js';
import '../../vendor/sakuga-vfx/popover.js';
import '../../vendor/sakuga-vfx/progress.js';
import '../../vendor/sakuga-vfx/pull-refresh.js';
import '../../vendor/sakuga-vfx/radio.js';
import '../../vendor/sakuga-vfx/rating.js';
import '../../vendor/sakuga-vfx/segmented.js';
import '../../vendor/sakuga-vfx/select.js';
import '../../vendor/sakuga-vfx/sortable.js';
import '../../vendor/sakuga-vfx/star-rating.js';
import '../../vendor/sakuga-vfx/stepper.js';
import '../../vendor/sakuga-vfx/swipe-deck.js';
import '../../vendor/sakuga-vfx/tabs.js';
import '../../vendor/sakuga-vfx/toggle.js';
import '../../vendor/sakuga-vfx/tooltip.js';

export const SAKUGA_COMPONENT_TAGS = [
  'sakuga-accordion',
  'sakuga-agent-status',
  'sakuga-button',
  'sakuga-checkbox',
  'sakuga-command',
  'sakuga-composer',
  'sakuga-copy',
  'sakuga-dial',
  'sakuga-dialog',
  'sakuga-dropzone',
  'sakuga-hold-button',
  'sakuga-input',
  'sakuga-notify-stack',
  'sakuga-otp',
  'sakuga-popover',
  'sakuga-progress',
  'sakuga-pull-refresh',
  'sakuga-radio',
  'sakuga-rating',
  'sakuga-segmented',
  'sakuga-select',
  'sakuga-slider',
  'sakuga-sortable',
  'sakuga-star-rating',
  'sakuga-stepper',
  'sakuga-swipe-deck',
  'sakuga-tabs',
  'sakuga-toast',
  'sakuga-toggle',
  'sakuga-tooltip',
];

// Ensure React 19 custom-element property assignment never throws on upstream getter-only properties.
if (typeof customElements !== 'undefined') {
  for (const tag of SAKUGA_COMPONENT_TAGS) {
    const Ctor = customElements.get(tag);
    if (!Ctor?.prototype) continue;
    for (const prop of ['value', 'min', 'max', 'open']) {
      const desc = Object.getOwnPropertyDescriptor(Ctor.prototype, prop);
      if (desc && typeof desc.get === 'function' && !desc.set) {
        Object.defineProperty(Ctor.prototype, prop, {
          configurable: true,
          enumerable: desc.enumerable ?? false,
          get: desc.get,
          set(val) {
            if (prop === 'open') {
              this.toggleAttribute('open', Boolean(val));
            } else if (val === undefined || val === null) {
              this.removeAttribute(prop);
            } else {
              this.setAttribute(prop, String(val));
            }
          },
        });
      }
    }
  }
}
