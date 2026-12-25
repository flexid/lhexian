<script setup lang="ts">
/** The cover of a PDF: the three circles, the name of the language and what the book is. */
defineProps<{
  /** The small line at the top. */
  kicker?: string
  title: string
  description?: string
  /** A Lhexian greeting at the foot. */
  greeting?: string
}>()

const { languageVersion } = useRuntimeConfig().public
</script>

<template>
  <div class="cover">
    <svg
      class="cover-mark"
      viewBox="0 0 600 600"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle
        cx="230"
        cy="215"
        r="170"
        fill="var(--lhx-mark-blue)"
      />
      <circle
        cx="400"
        cy="235"
        r="170"
        fill="var(--lhx-mark-gold)"
      />
      <circle
        cx="300"
        cy="380"
        r="170"
        fill="var(--lhx-mark-red)"
      />
    </svg>
    <p
      v-if="kicker"
      class="cover-kicker"
    >
      {{ kicker }}
    </p>
    <div class="cover-main">
      <p class="cover-name">
        {{ ENDONYM }}
      </p>
      <div class="cover-rule" />
      <h1 class="cover-title">
        {{ title }}
      </h1>
      <p
        v-if="description"
        class="cover-text"
      >
        {{ description }}
      </p>
    </div>
    <p class="cover-foot">
      <LhxText v-if="greeting">
        {{ greeting }}
      </LhxText>
      <span v-else />
      <span>v{{ languageVersion }}</span>
    </p>
  </div>
</template>

<style scoped>
.cover {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: var(--color-ink-50);
  color: var(--color-ink-900);
}

.cover-mark {
  position: absolute;
  top: -8mm;
  right: -22mm;
  width: 182mm;
  height: 182mm;
  isolation: isolate;
}

.cover-mark circle {
  mix-blend-mode: multiply;
}

.cover-kicker {
  position: absolute;
  top: 18mm;
  left: 20mm;
  max-width: 60mm;
  font-size: 8pt;
  font-weight: 700;
  line-height: 1.6;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}

.cover-main {
  position: absolute;
  right: 20mm;
  bottom: 38mm;
  left: 20mm;
}

.cover-name {
  font-family: var(--font-serif);
  font-size: 84pt;
  font-weight: 900;
  line-height: 0.95;
  letter-spacing: -0.025em;
}

.cover-rule {
  width: 30mm;
  height: 2.2mm;
  margin: 7mm 0 6mm;
  background: var(--color-ember-500);
}

.cover-title {
  font-family: var(--font-serif);
  font-size: 21pt;
  font-weight: 600;
  letter-spacing: 0;
  color: inherit;
}

.cover-text {
  max-width: 125mm;
  margin-top: 3mm;
  font-size: 10.5pt;
  line-height: 1.55;
  color: var(--color-ink-500);
}

.cover-foot {
  position: absolute;
  right: 20mm;
  bottom: 14mm;
  left: 20mm;
  display: flex;
  justify-content: space-between;
  border-top: 1pt solid var(--color-ink-900);
  padding-top: 3mm;
  font-family: var(--font-serif);
  font-size: 11pt;
  font-weight: 600;
  color: var(--color-ember-600);
}
</style>
