<script setup lang="ts">
import '~/assets/styles/technology.css'
</script>

<template>
  <section
    id="technology"
    class="technology-scene"
    aria-labelledby="technology-title"
    data-technology-section
  >
    <div
      class="technology-backdrop"
      data-technology-background
      aria-hidden="true"
    />

    <div class="technology-stage" data-technology-stage>
      <div class="technology-grid" data-technology-intro-stage>
        <div class="technology-art" aria-hidden="true" data-technology-art>
          <div class="technology-art__halo" />
          <img
            class="technology-art__sculpture"
            src="/media/technology/sculpture-dark.webp"
            width="1800"
            height="1800"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            fetchpriority="low"
            draggable="false"
            data-technology-sculpture
          >
          <div class="technology-art__scrim" data-technology-scrim />
        </div>

        <div class="technology-content" data-technology-content>
          <div class="technology-introduction" data-technology-introduction>
            <h2 id="technology-title" class="technology-content__title">
              <span>EVERY DETAIL,</span>
              <span>PLANNED BEFORE</span>
              <span>IT BEGINS.</span>
            </h2>

            <p class="technology-content__introduction">
              From digital scans to considered smile planning, every decision is shaped with clarity before care begins.
            </p>
          </div>

          <div class="technology-capabilities" data-technology-capabilities>
            <article class="technology-capability">
              <div class="technology-capability__copy">
                <h3>DIGITAL SMILE DESIGN</h3>
                <p>Explore proportions, balance and aesthetic direction before treatment begins.</p>
              </div>
              <svg
                class="technology-capability__mark"
                aria-hidden="true"
                viewBox="0 0 160 96"
                fill="none"
              >
                <path d="M13 58C30 36 50 25 80 25C110 25 130 36 147 58" />
                <path d="M25 64C42 47 58 40 80 40C102 40 118 47 135 64" />
                <path d="M43 69C56 59 68 55 80 55C92 55 104 59 117 69" />
              </svg>
            </article>

            <article class="technology-capability">
              <div class="technology-capability__copy">
                <h3>3D DIAGNOSTICS</h3>
                <p>Detailed digital imaging supports clearer assessment and more considered planning.</p>
              </div>
              <svg
                class="technology-capability__mark"
                aria-hidden="true"
                viewBox="0 0 160 96"
                fill="none"
              >
                <path d="M31 75C31 44 52 20 80 20C108 20 129 44 129 75" />
                <path d="M47 75C47 53 61 36 80 36C99 36 113 53 113 75" />
                <path d="M63 75C63 63 70 53 80 53C90 53 97 63 97 75" />
              </svg>
            </article>

            <article class="technology-capability">
              <div class="technology-capability__copy">
                <h3>GUIDED PRECISION</h3>
                <p>Digital planning helps translate intention into controlled, carefully coordinated care.</p>
              </div>
              <svg
                class="technology-capability__mark"
                aria-hidden="true"
                viewBox="0 0 160 72"
                fill="none"
              >
                <path d="M18 36H142" />
                <path d="M80 11V61" />
                <circle cx="80" cy="36" r="14" />
                <path d="M37 29V43M123 29V43" />
              </svg>
            </article>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
