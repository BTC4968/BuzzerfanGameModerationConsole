import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type SportsIconName =
  | 'add'
  | 'check_circle'
  | 'close'
  | 'delete'
  | 'edit'
  | 'image'
  | 'person_check'
  | 'person_off'
  | 'radio_button_unchecked'
  | 'restart_alt'
  | 'upload_file';

@Component({
  selector: 'app-sports-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      @switch (name()) {
        @case ('add') {
          <path d="M12 5V19" />
          <path d="M5 12H19" />
        }
        @case ('check_circle') {
          <circle cx="12" cy="12" r="9" />
          <path d="M8.5 12.5L11 15L16 9" />
        }
        @case ('close') {
          <path d="M6 6L18 18" />
          <path d="M18 6L6 18" />
        }
        @case ('delete') {
          <path d="M4 7H20" />
          <path d="M7 7L8 19H16L17 7" />
          <path d="M9 4H15L16 7H8L9 4Z" />
          <path d="M10 11V16" />
          <path d="M14 11V16" />
        }
        @case ('edit') {
          <path d="M4 16.5V20H7.5L18.8 8.7C19.4 8.1 19.4 7.1 18.8 6.5L17.5 5.2C16.9 4.6 15.9 4.6 15.3 5.2L4 16.5Z" />
          <path d="M13.7 6.8L17.2 10.3" />
        }
        @case ('image') {
          <rect x="4" y="5" width="16" height="14" rx="2" />
          <path d="M7 15L11 11L14 14L17 11" />
          <circle cx="9" cy="9" r="1" />
        }
        @case ('person_check') {
          <circle cx="9" cy="8" r="3" />
          <path d="M4.5 19C5.7 16.3 7.4 15 9 15C10.6 15 12.3 16.3 13.5 19" />
          <path d="M14.5 13.5L16.2 15.2L20 11.4" />
        }
        @case ('person_off') {
          <circle cx="9" cy="8" r="3" />
          <path d="M4.5 19C5.7 16.3 7.4 15 9 15C10.6 15 12.3 16.3 13.5 19" />
          <path d="M16 5L6 19" />
        }
        @case ('radio_button_unchecked') {
          <circle cx="12" cy="12" r="7" />
        }
        @case ('restart_alt') {
          <path d="M20 6V12H14" />
          <path d="M19 12A7 7 0 1 1 16.5 6.6" />
        }
        @case ('upload_file') {
          <path d="M12 4V14" />
          <path d="M8.5 7.5L12 4L15.5 7.5" />
          <path d="M5 15V19H19V15" />
        }
        @default {}
      }
    </svg>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        line-height: 0;
      }

      svg {
        width: 1em;
        height: 1em;
        overflow: visible;
        fill: none;
        stroke: currentColor;
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
    `,
  ],
})
export class SportsIconComponent {
  readonly name = input.required<SportsIconName>();
}
