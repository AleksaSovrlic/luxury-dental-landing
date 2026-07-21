<script setup lang="ts">
import LuxuryHeader from '~/components/hero/LuxuryHeader.vue'

const sculptureSource = '/media/hero/sculpture-light-desktop.webp'
</script>

<template>
  <section id="experience" class="luxury-hero" aria-labelledby="hero-title">
    <div class="luxury-hero__atmosphere" aria-hidden="true" />

    <LuxuryHeader />

    <div class="luxury-hero__sculpture luxury-hero__sculpture--rear" aria-hidden="true">
      <img
        :src="sculptureSource"
        alt=""
        width="2752"
        height="1536"
        loading="eager"
        fetchpriority="high"
        decoding="async"
        draggable="false"
      >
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
