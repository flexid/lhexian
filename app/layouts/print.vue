<script setup lang="ts">
/**
 * The layout of the pages that become PDFs: no header, no footer, only sheets of paper.
 * The PDF build opens these pages in a browser and prints them; they are not part of the navigation.
 */
provide(PRINTING, true)

useHead({ htmlAttrs: { class: 'print-sheets' } })
useSeoMeta({ robots: 'noindex, nofollow' })
</script>

<template>
  <main>
    <slot />
  </main>
</template>

<style>
/*
 * Not scoped: the sheets are filled with copies of the content, made outside the templates.
 * Every rule starts at the class this layout puts on the document.
 */
@page sheet {
  size: 210mm 297mm;
  margin: 0;
}

html.print-sheets,
html.print-sheets.dark {
  /* The scale of the printed manual: running text of about 9.5 pt. */
  font-size: 12.5px;
  print-color-adjust: exact;
  -webkit-print-color-adjust: exact;

  /* White paper, cream cards. */
  --ui-bg: #fff;
  --ui-bg-muted: #fff;
  --ui-bg-elevated: var(--color-ink-50);
  --ui-bg-accented: var(--color-ink-100);
  --ui-bg-inverted: var(--color-ink-900);
  --ui-text-dimmed: #667080;
  --ui-text-muted: var(--color-ink-500);
  --ui-text-toned: var(--color-ink-700);
  --ui-text: var(--color-ink-900);
  --ui-text-highlighted: var(--color-ink-950);
  --ui-border: var(--color-ink-200);
  --ui-border-accented: var(--color-ink-400);
  --ui-border-inverted: var(--color-ink-900);
  --lhx-word: var(--color-ember-600);
}

html.print-sheets body {
  /* The whole document is printed on sheets without a margin: the margins are inside the sheets. */
  page: sheet;
  margin: 0;
  background: #fff;
  font-size: 1rem;
  line-height: 1.5;
}

/* The content waits here, as wide as a sheet, until it has been laid out. */
.print-sheets .sheet-source {
  width: 170mm;
  margin: 0 auto;
}

.print-sheets .sheet {
  position: relative;
  width: 210mm;
  height: 297mm;
  overflow: hidden;
  break-after: page;
  break-inside: avoid;
  background: #fff;
}

/* Nothing follows the last sheet, so no empty page follows it either. */
.print-sheets .sheet:last-child {
  break-after: auto;
}

.print-sheets .sheet-inner {
  position: absolute;
  top: 16mm;
  right: 20mm;
  left: 20mm;
  display: flow-root;
  height: 261mm;
  overflow: hidden;
}

.print-sheets .sheet-foot {
  position: absolute;
  right: 20mm;
  bottom: 9mm;
  left: 20mm;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  border-top: 0.5pt solid var(--color-ink-200);
  padding-top: 2.6mm;
  font-size: 7pt;
  line-height: 1.3;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--color-ink-500);
}

.print-sheets .sheet-foot b {
  font-weight: 600;
  color: var(--color-ink-900);
}

.print-sheets .sheet-foot :lang(x-lhx) {
  font-size: 8.5pt;
  letter-spacing: 0;
  text-transform: none;
}

/* A cover fills the sheet to its edges. */
.print-sheets .sheet-bleed {
  position: absolute;
  inset: 0;
}

/* On screen the sheets lie below each other on a grey desk, so they can be looked over before printing. */
@media screen {
  html.print-sheets body {
    background: var(--color-ink-300);
  }

  .print-sheets .sheet {
    margin: 8mm auto;
    box-shadow: var(--shadow-lg);
  }

  .print-sheets .sheet-source {
    background: #fff;
  }
}

/*
 * Paper is narrower than patience: blocks follow each other more closely than on a screen. The rules name
 * the places where running text stands (a sheet, a piece of a block that was split, a column, a card).
 * They are wrapped in :where(), so they weigh nothing: they replace the spacing of the screen, and any
 * component that spaces its own parts keeps the last word.
 */
:where(.print-sheets :is(.sheet-inner, [data-shell], .columns-side, .lesson-card-body, .answers > div) > :is(p, ul, ol)) {
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
  line-height: 1.5;
}

:where(.print-sheets :is(.sheet-inner, [data-shell], .columns-side) > :is(div, dl, table, figure, section)) {
  margin-top: 0.8rem;
  margin-bottom: 0.8rem;
}

:where(.print-sheets .sheet-inner :is(.list-disc, .list-decimal) > li) {
  margin-top: 0.2rem;
  margin-bottom: 0.2rem;
  line-height: 1.5;
}

:where(.print-sheets .sheet-inner) :where(h2, h3):where(:not(.label-caps)) {
  margin-top: 1.3rem;
  margin-bottom: 0.45rem;
}

:where(.print-sheets .sheet-inner) :where(h2):where(:not(.label-caps)) {
  font-size: 12.5pt;
  line-height: 1.2;
}

:where(.print-sheets .sheet-inner) :where(td, th) {
  padding-top: 0.28rem;
  padding-bottom: 0.28rem;
}

:where(.print-sheets .sheet-inner .lesson-card) {
  padding: 0.7rem 1rem;
}

/* Nothing stands above the first block of a sheet or a column. */
:where(.print-sheets :is(.sheet-inner, .columns-side)) > :where(:first-child) {
  margin-top: 0;
}
</style>
