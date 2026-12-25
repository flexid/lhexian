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
    // Tables in the lessons look like the tables of the printed manual: no box, a dark rule under the
    // header and a thin rule under every row. The table itself is app/components/content/ProseTable.vue.
    prose: {
      thead: { base: 'bg-transparent' },
      th: { base: 'py-0 pb-1.5 px-0 pe-4 align-bottom border-e-0 first:border-s-0 border-t-0 border-inverted text-xs font-bold uppercase tracking-[0.12em] text-muted' },
      td: { base: 'py-2 px-0 pe-4 align-baseline border-e-0 first:border-s-0 border-default text-base' },
    },
  },
})
