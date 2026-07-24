<script setup lang="ts">
import LuxuryHeader from '~/components/hero/LuxuryHeader.vue'
import { useHeroIntroMotion } from '~/composables/useHeroIntroMotion'

const desktopSculptureSource = '/media/hero/sculpture-light-desktop.webp'
const mobileSculptureSource = '/media/hero/sculpture-light-mobile.webp'
const heroElement = ref<HTMLElement | null>(null)

useHeroIntroMotion(heroElement)
</script>

<template>
  <section
    id="experience"
    ref="heroElement"
    class="luxury-hero"
    aria-labelledby="hero-title"
    data-hero-intro="pending"
  >
    <div class="luxury-hero__atmosphere" aria-hidden="true" />
    <div
      class="luxury-hero__transition-atmosphere"
      aria-hidden="true"
      data-hero-transition="atmosphere"
    />

    <LuxuryHeader />

    <div class="luxury-hero__art" aria-hidden="true" data-hero-motion="sculpture">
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

    <div
      class="luxury-hero__bridge"
      aria-hidden="true"
      data-hero-transition="bridge"
    >
      <img
        src="/media/transition/sculpture-bridge.webp"
        alt=""
        width="1800"
        height="1800"
        loading="lazy"
        decoding="async"
        fetchpriority="low"
        draggable="false"
        data-hero-transition-bridge
      >
    </div>

    <div class="luxury-hero__title-block" data-hero-transition="content">
      <p class="luxury-hero__eyebrow" data-hero-motion="eyebrow">
        DIGITAL PRECISION <span>·</span> HUMAN CARE
      </p>
      <h1 id="hero-title" class="luxury-hero__title">
        <span class="luxury-hero__title-line" data-hero-title-mask>
          <span class="luxury-hero__title-line-text" data-hero-title-line>PRECISION,</span>
        </span>
        <span class="luxury-hero__title-line" data-hero-title-mask>
          <span class="luxury-hero__title-line-text" data-hero-title-line>SHAPED INTO</span>
        </span>
        <span class="luxury-hero__title-line" data-hero-title-mask>
          <span class="luxury-hero__title-line-text" data-hero-title-line>A SMILE.</span>
        </span>
      </h1>
      <div id="consultation" class="luxury-hero__consultation">
        <p data-hero-motion="copy">Digital planning, refined aesthetics, and care designed around you.</p>
        <a class="luxury-hero__primary-action" href="#consultation" data-hero-motion="primary-action">
          <span>REQUEST A CONSULTATION</span>
          <svg aria-hidden="true" viewBox="0 0 18 18">
            <path d="M3.5 9h10M10 5l4 4-4 4" />
          </svg>
        </a>
      </div>
    </div>
  </section>
</template>
