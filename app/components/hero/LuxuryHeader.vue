<script setup lang="ts">
const menuOpen = ref(false)
const menuButton = ref<HTMLButtonElement | null>(null)
const menuPanel = ref<HTMLElement | null>(null)

const navigation = [
  { label: 'EXPERIENCE', href: '#experience' },
  { label: 'TREATMENTS', href: '#consultation' },
  { label: 'TECHNOLOGY', href: '#consultation' },
  { label: 'CLINIC', href: '#consultation' },
  { label: 'CONTACT', href: '#consultation' },
]

async function toggleMenu() {
  menuOpen.value = !menuOpen.value

  if (menuOpen.value) {
    await nextTick()
    menuPanel.value?.querySelector<HTMLAnchorElement>('a')?.focus()
  }
}

function closeMenu(restoreFocus = false) {
  if (!menuOpen.value) return

  menuOpen.value = false
  if (restoreFocus) nextTick(() => menuButton.value?.focus())
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && menuOpen.value) closeMenu(true)
}

onMounted(() => document.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <header class="luxury-header">
    <a class="luxury-header__brand" href="#experience" aria-label="Lumera Dental, home">
      <span class="luxury-header__brand-name">LUMERA</span>
      <span class="luxury-header__brand-descriptor">DENTAL</span>
    </a>

    <nav class="luxury-header__desktop-nav" aria-label="Primary navigation">
      <a v-for="item in navigation" :key="item.label" :href="item.href">
        {{ item.label }}
      </a>
    </nav>

    <a class="luxury-header__appointment" href="#consultation">
      <span>REQUEST APPOINTMENT</span>
      <svg aria-hidden="true" viewBox="0 0 16 16">
        <path d="M3 8h9M9 4l4 4-4 4" />
      </svg>
    </a>

    <button
      ref="menuButton"
      class="luxury-header__menu-button"
      type="button"
      aria-controls="mobile-navigation"
      :aria-expanded="menuOpen"
      :aria-label="menuOpen ? 'Close menu' : 'Open menu'"
      @click="toggleMenu"
    >
      <span aria-hidden="true">{{ menuOpen ? 'CLOSE' : 'MENU' }}</span>
    </button>

    <nav
      v-if="menuOpen"
      id="mobile-navigation"
      ref="menuPanel"
      class="luxury-header__mobile-nav"
      aria-label="Mobile navigation"
    >
      <a
        v-for="item in navigation"
        :key="item.label"
        :href="item.href"
        @click="closeMenu()"
      >
        {{ item.label }}
      </a>
      <a class="luxury-header__mobile-appointment" href="#consultation" @click="closeMenu()">
        REQUEST APPOINTMENT
      </a>
    </nav>
  </header>
</template>
