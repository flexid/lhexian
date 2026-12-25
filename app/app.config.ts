/**
 * Maps the semantic colours of the component kit onto the Lhexian palette.
 * The palette itself (and every other design token) lives in app/assets/css/main.css.
 */
export default defineAppConfig({
  ui: {
    colors: {
      primary: 'tide',
      secondary: 'ember',
      success: 'moss',
      info: 'tide',
      warning: 'gold',
      error: 'ember',
      neutral: 'ink',
    },
  },
})
