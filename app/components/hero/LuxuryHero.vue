<script setup lang="ts">
import LuxuryHeader from '~/components/hero/LuxuryHeader.vue'

const desktopSculptureSource = '/media/hero/sculpture-light-desktop.webp'
const mobileSculptureSource = '/media/hero/sculpture-light-mobile.webp'
</script>

<template>
  <section id="experience" class="luxury-hero" aria-labelledby="hero-title">
    <div class="luxury-hero__atmosphere" aria-hidden="true" />

    <LuxuryHeader />

    <div class="luxury-hero__art" aria-hidden="true">
      <picture class="luxury-hero__picture">
        <source
          media="(max-width: 640px)"
          :srcset="mobileSculptureSource"
          width="1776"
          height="700"
        >
        <img
          :src="desktopSculptureSource"
          alt=""
          width="2752"
          height="1536"
          loading="eager"
          fetchpriority="high"
          decoding="async"
          draggable="false"
        >
      </picture>
    </div>

    <div class="luxury-hero__title-block">
      <p class="luxury-hero__eyebrow">DIGITAL PRECISION <span>·</span> HUMAN CARE</p>
      <h1 id="hero-title" class="luxury-hero__title">
        <span>PRECISION,</span>
        <span>SHAPED INTO</span>
        <span>A SMILE.</span>
      </h1>
      <div id="consultation" class="luxury-hero__consultation">
        <p>Digital planning, refined aesthetics, and care designed around you.</p>
        <a class="luxury-hero__primary-action" href="#consultation">
          <span>REQUEST A CONSULTATION</span>
          <svg aria-hidden="true" viewBox="0 0 18 18">
            <path d="M3.5 9h10M10 5l4 4-4 4" />
          </svg>
        </a>
      </div>
    </div>
  </section>
</template>
