<script setup lang="ts">
/** The sandbank at low tide, with the three hats: one from the north, one from the south and one from nearby. */

/** The three hats, from left to right. */
const HATS = [
  { fill: '#2F6DB5', transform: 'translate(236,100) rotate(-10)' },
  { fill: '#D9981A', transform: 'translate(340,93) rotate(3)' },
  { fill: '#D4482B', transform: 'translate(444,100) rotate(11)' },
]

/** One line of ripples across the water. */
const WAVES = `M0,137 q12,-5 24,0${' t24,0'.repeat(28)}`
</script>

<template>
  <figure class="my-8">
    <svg
      class="w-full"
      viewBox="0 0 680 150"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        width="680"
        height="150"
        fill="#FAF3E3"
      />
      <circle
        cx="585"
        cy="128"
        r="24"
        fill="#F4B92B"
      />
      <path
        d="M70,129 C190,80 490,80 610,129 Z"
        fill="#E6D3A1"
      />
      <g
        v-for="hat in HATS"
        :key="hat.fill"
        :transform="hat.transform"
      >
        <path
          d="M-17,0 C-17,-23 -11,-31 0,-31 C11,-31 17,-23 17,0 Z"
          :fill="hat.fill"
        />
        <rect
          x="-17"
          y="-10"
          width="34"
          height="5"
          fill="#17243A"
          opacity=".8"
        />
        <ellipse
          cx="0"
          cy="0"
          rx="31"
          ry="6.5"
          :fill="hat.fill"
        />
      </g>
      <rect
        y="128"
        width="680"
        height="22"
        fill="#17243A"
      />
      <path
        :d="WAVES"
        fill="none"
        stroke="#5E7BA6"
        stroke-width="1.3"
      />
      <g fill="#FAF3E3">
        <ellipse
          cx="112"
          cy="126"
          rx="10"
          ry="5.5"
        />
        <circle
          cx="121"
          cy="119"
          r="4"
        />
      </g>
      <path
        d="M124.5,118.5 l6,1.5 l-6,1.5 z"
        fill="#F4B92B"
      />
    </svg>
    <figcaption class="mt-2 text-sm text-muted">
      <slot mdc-unwrap="p" />
    </figcaption>
  </figure>
</template>
