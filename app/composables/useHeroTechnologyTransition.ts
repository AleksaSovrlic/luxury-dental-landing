import { gsap } from 'gsap'
import { nextTick, onBeforeUnmount, onMounted, type Ref } from 'vue'

const DESKTOP_QUERY = '(min-width: 1025px)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const INTRO_REQUEST_EVENT = 'lumera:hero-transition-request'
const INTRO_COMPLETE_EVENT = 'lumera:hero-intro-complete'
const TRIGGER_ID = 'lumera-hero-technology-transition'

type ScrollTriggerModule = typeof import('gsap/ScrollTrigger')
type ScrollTriggerPlugin = ScrollTriggerModule['ScrollTrigger']

type AssetState = {
  loading: string | null
  fetchPriority: string | null
}

export function useHeroTechnologyTransition(rootRef: Ref<HTMLElement | null>) {
  let rootElement: HTMLElement | null = null
  let heroElement: HTMLElement | null = null
  let matchMediaContext: gsap.MatchMedia | undefined
  let scrollTrigger: ScrollTriggerPlugin | undefined
  let destroyed = false
  let introReady = false
  let transitionInitialized = false

  const requestIntroCompletion = () => {
    if (heroElement?.dataset.heroIntro !== 'complete') {
      heroElement?.dispatchEvent(new CustomEvent(INTRO_REQUEST_EVENT))
    }
  }

  const removeReadinessListeners = () => {
    heroElement?.removeEventListener(INTRO_COMPLETE_EVENT, handleIntroComplete)
    window.removeEventListener('scroll', handleInitialScroll)
  }

  const handleInitialScroll = () => {
    requestIntroCompletion()
  }

  function handleIntroComplete() {
    introReady = true
    removeReadinessListeners()
    initializeResponsiveTransition()
  }

  const prepareDesktopAssets = async () => {
    if (!rootElement) return

    const darkSculpture = rootElement.querySelector<HTMLImageElement>('[data-technology-sculpture]')
    const lightSculpture = rootElement.querySelector<HTMLImageElement>('[data-hero-motion="sculpture"] img')

    const imagePromises = [lightSculpture, darkSculpture]
      .filter((image): image is HTMLImageElement => Boolean(image))
      .map(async (image) => {
        if (image.complete) {
          await image.decode().catch(() => undefined)
          return
        }

        await new Promise<void>((resolve) => {
          image.addEventListener('load', () => resolve(), { once: true })
          image.addEventListener('error', () => resolve(), { once: true })
        })
        await image.decode().catch(() => undefined)
      })

    const fontPromise = document.fonts?.ready ?? Promise.resolve()
    await Promise.allSettled([fontPromise, ...imagePromises])
  }

  const getAssetState = (image: HTMLImageElement): AssetState => ({
    loading: image.getAttribute('loading'),
    fetchPriority: image.getAttribute('fetchpriority'),
  })

  const restoreAssetState = (image: HTMLImageElement, state: AssetState) => {
    if (state.loading === null) image.removeAttribute('loading')
    else image.setAttribute('loading', state.loading)

    if (state.fetchPriority === null) image.removeAttribute('fetchpriority')
    else image.setAttribute('fetchpriority', state.fetchPriority)
  }

  const setupDesktopTransition = () => {
    if (!rootElement || !heroElement || !scrollTrigger) return () => {}

    const select = gsap.utils.selector(rootElement)
    const heroContent = select('[data-hero-transition="content"]')
    const lightArt = select('[data-hero-motion="sculpture"]')
    const heroAtmosphere = select('.luxury-hero__atmosphere')
    const transitionAtmosphere = select('[data-hero-transition="atmosphere"]')
    const transitionSpacer = select('[data-hero-technology-spacer]')
    const technologySection = select('[data-technology-section]')
    const technologyBackdrop = select('[data-technology-background]')
    const technologyArt = select('[data-technology-art]')
    const technologyHalo = select('.technology-art__halo')
    const darkSculpture = select('[data-technology-sculpture]')
    const technologyScrim = select('[data-technology-scrim]')
    const technologyContent = select('[data-technology-content]')
    const technologyIntroduction = select('[data-technology-introduction]')
    const technologyTitleLines = select('[data-technology-introduction] h2 span')
    const technologyCopy = select('[data-technology-introduction] > p')
    const technologyCapabilities = select('[data-technology-capabilities]')
    const technologyCapabilityItems = select('[data-technology-capabilities] .technology-capability')

    const targetsAreValid = heroContent.length === 1
      && lightArt.length === 1
      && heroAtmosphere.length === 1
      && transitionAtmosphere.length === 1
      && transitionSpacer.length === 1
      && technologySection.length === 1
      && technologyBackdrop.length === 1
      && technologyArt.length === 1
      && technologyHalo.length === 1
      && darkSculpture.length === 1
      && technologyScrim.length === 1
      && technologyContent.length === 1
      && technologyIntroduction.length === 1
      && technologyTitleLines.length === 3
      && technologyCopy.length === 1
      && technologyCapabilities.length === 1
      && technologyCapabilityItems.length === 3

    if (!targetsAreValid) return () => {}

    const heroContentElement = heroContent[0] as HTMLElement
    const lightArtElement = lightArt[0] as HTMLElement
    const heroAtmosphereElement = heroAtmosphere[0] as HTMLElement
    const transitionAtmosphereElement = transitionAtmosphere[0] as HTMLElement
    const transitionSpacerElement = transitionSpacer[0] as HTMLElement
    const technologyBackdropElement = technologyBackdrop[0] as HTMLElement
    const technologyHaloElement = technologyHalo[0] as HTMLElement
    const darkSculptureElement = darkSculpture[0] as HTMLElement
    const technologySectionElement = technologySection[0] as HTMLElement
    const technologyScrimElement = technologyScrim[0] as HTMLElement
    const technologyArtElement = technologyArt[0] as HTMLElement
    const technologyContentElement = technologyContent[0] as HTMLElement
    const technologyIntroductionElement = technologyIntroduction[0] as HTMLElement
    const technologyCopyElement = technologyCopy[0] as HTMLElement

    rootElement.dataset.heroTechnologyTransition = 'active'
    scrollTrigger.getById(TRIGGER_ID)?.kill(true)

    let timeline: gsap.core.Timeline | undefined
    let context: gsap.Context | undefined
    let releaseTransitionScene = () => {}

    try {
      context = gsap.context(() => {
      const getScrollDistance = () => heroElement!.offsetHeight * 1.65
      const getSpacerHeight = () => getScrollDistance() - heroElement!.offsetHeight

      const applyLayoutCompensation = () => {
        gsap.set(transitionSpacerElement, { height: getSpacerHeight() })
      }

      const getLightDestination = () => {
        const lightRect = lightArtElement.getBoundingClientRect()
        const darkRect = darkSculptureElement.getBoundingClientRect()
        const heroRect = heroElement!.getBoundingClientRect()
        const technologyRect = technologySectionElement.getBoundingClientRect()
        const lightX = Number(gsap.getProperty(lightArtElement, 'x')) || 0
        const lightY = Number(gsap.getProperty(lightArtElement, 'y')) || 0
        const lightCenterX = lightRect.left + lightRect.width / 2 - lightX
        const lightCenterY = lightRect.top + lightRect.height / 2 - lightY - heroRect.top
        const darkCenterX = darkRect.left + darkRect.width / 2
        const darkCenterY = darkRect.top + darkRect.height / 2
          - (transitionSceneLocked ? 0 : technologyRect.top)
        const scale = gsap.utils.clamp(
          0.42,
          0.66,
          (darkSculptureElement.offsetWidth / lightArtElement.offsetWidth) * 1.04,
        )

        return {
          x: darkCenterX - lightCenterX,
          y: darkCenterY - lightCenterY,
          scale,
        }
      }

      const animatedTargets = [
        heroContentElement,
        lightArtElement,
        heroAtmosphereElement,
        transitionAtmosphereElement,
        technologyBackdropElement,
        technologyHaloElement,
        darkSculptureElement,
        technologyScrimElement,
        technologyIntroductionElement,
        ...technologyTitleLines,
        technologyCopyElement,
        ...technologyCapabilityItems,
      ]

      const applyWillChange = () => {
        gsap.set(animatedTargets, { willChange: 'transform,opacity,clip-path' })
      }

      const clearWillChange = () => {
        gsap.set(animatedTargets, { clearProps: 'willChange' })
      }

      let transitionSceneLocked = false

      const clearFixedSceneProperties = () => {
        gsap.set(technologyBackdropElement, {
          clearProps: 'position,inset,top,right,bottom,left,width,height,zIndex',
        })
        gsap.set([technologyArtElement, technologyContentElement], {
          clearProps: 'position,inset,top,right,bottom,left,width,height,maxWidth,margin,zIndex',
        })
        transitionSceneLocked = false
      }

      const lockTransitionScene = () => {
        if (transitionSceneLocked) return

        clearFixedSceneProperties()
        const technologyRect = technologySectionElement.getBoundingClientRect()
        const artRect = technologyArtElement.getBoundingClientRect()
        const contentRect = technologyContentElement.getBoundingClientRect()

        gsap.set(technologyBackdropElement, {
          position: 'fixed',
          inset: 'auto',
          top: 0,
          left: 0,
          width: technologyRect.width,
          height: technologyRect.height,
          zIndex: 4,
        })
        gsap.set(technologyArtElement, {
          position: 'fixed',
          top: artRect.top - technologyRect.top,
          left: artRect.left,
          width: artRect.width,
          height: artRect.height,
          maxWidth: 'none',
          margin: 0,
          zIndex: 11,
        })
        gsap.set(technologyContentElement, {
          position: 'fixed',
          top: contentRect.top - technologyRect.top,
          left: contentRect.left,
          width: contentRect.width,
          height: contentRect.height,
          maxWidth: 'none',
          margin: 0,
          zIndex: 21,
        })

        transitionSceneLocked = true
      }

      const settleTimeline = (progress: 0 | 1) => {
        timeline?.scrollTrigger?.getTween()?.progress(1)
        timeline?.progress(progress)
        clearWillChange()
        clearFixedSceneProperties()
      }

      releaseTransitionScene = clearFixedSceneProperties
      applyLayoutCompensation()

      timeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          id: TRIGGER_ID,
          trigger: heroElement,
          start: 'top top',
          end: () => `+=${getScrollDistance()}`,
          pin: heroElement,
          pinSpacing: false,
          scrub: 0.48,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onRefreshInit: () => {
            clearFixedSceneProperties()
            applyLayoutCompensation()
          },
          onRefresh: self => {
            if (self.progress > 0 && self.progress < 1) lockTransitionScene()
          },
          onEnter: () => {
            lockTransitionScene()
            applyWillChange()
          },
          onEnterBack: () => {
            lockTransitionScene()
            applyWillChange()
          },
          onLeave: () => settleTimeline(1),
          onLeaveBack: () => settleTimeline(0),
        },
      })

      timeline
        .fromTo(technologyBackdropElement, {
          opacity: 0,
        }, {
          opacity: 1,
          duration: 0.58,
        }, 0.1)
        .fromTo(darkSculptureElement, {
          scale: 0.965,
          rotation: 0.6,
          transformOrigin: '50% 50%',
        }, {
          scale: 1,
          rotation: 0,
          duration: 0.73,
          ease: 'power2.out',
        }, 0)
        .to(heroContentElement, {
          opacity: 0,
          y: -46,
          scale: 0.992,
          duration: 0.22,
          ease: 'power3.in',
        }, 0.02)
        .to(heroAtmosphereElement, {
          opacity: 0,
          duration: 0.42,
        }, 0.08)
        .to(transitionAtmosphereElement, {
          opacity: 1,
          duration: 0.48,
        }, 0.1)
        .to(lightArtElement, {
          x: () => getLightDestination().x,
          y: () => getLightDestination().y,
          scale: () => getLightDestination().scale,
          rotation: -0.7,
          transformOrigin: '50% 50%',
          duration: 0.54,
          ease: 'power2.inOut',
        }, 0.09)
        .to(lightArtElement, {
          opacity: 0,
          duration: 0.34,
          ease: 'power1.inOut',
        }, 0.28)
        .fromTo(darkSculptureElement, {
          opacity: 0,
        }, {
          opacity: 1,
          duration: 0.34,
          ease: 'power1.inOut',
        }, 0.29)
        .fromTo(technologyHaloElement, {
          opacity: 0,
        }, {
          opacity: 1,
          duration: 0.36,
          ease: 'power1.inOut',
        }, 0.28)
        .fromTo(technologyScrimElement, {
          opacity: 0,
        }, {
          opacity: 0.5,
          duration: 0.14,
          ease: 'power2.out',
        }, 0.67)
        .to(technologyScrimElement, {
          opacity: 0,
          duration: 0.18,
        }, 0.82)
        .fromTo(technologyTitleLines, {
          opacity: 0,
          yPercent: 24,
          clipPath: 'inset(100% 0% 0% 0%)',
        }, {
          opacity: 1,
          yPercent: 0,
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.18,
          stagger: 0.035,
          ease: 'power4.out',
        }, 0.72)
        .fromTo(technologyCopyElement, {
          opacity: 0,
          y: 18,
        }, {
          opacity: 1,
          y: 0,
          duration: 0.18,
          ease: 'power3.out',
        }, 0.82)
        .fromTo(technologyCapabilityItems, {
          opacity: 0,
          y: 28,
        }, {
          opacity: 1,
          y: 0,
          duration: 0.14,
          stagger: 0.04,
          ease: 'power3.out',
        }, 0.78)

      timeline.scrollTrigger?.refresh()
      }, rootElement)
    } catch {
      timeline?.kill()
      context?.revert()
      releaseTransitionScene()
      rootElement.removeAttribute('data-hero-technology-transition')
      return () => {}
    }

    return () => {
      timeline?.scrollTrigger?.kill(true)
      timeline?.kill()
      context?.revert()
      releaseTransitionScene()
      rootElement?.removeAttribute('data-hero-technology-transition')
    }
  }

  const initializeResponsiveTransition = () => {
    if (!introReady || transitionInitialized || destroyed || !scrollTrigger) return
    transitionInitialized = true

    matchMediaContext = gsap.matchMedia()
    matchMediaContext.add({
      desktop: DESKTOP_QUERY,
      reduce: REDUCED_MOTION_QUERY,
    }, (context) => {
      if (!context.conditions?.desktop || context.conditions.reduce) return

      let disposed = false
      let cleanup = () => {}
      const darkImage = rootElement?.querySelector<HTMLImageElement>('[data-technology-sculpture]')
      const originalAssetState = darkImage ? getAssetState(darkImage) : undefined

      if (darkImage) {
        darkImage.loading = 'eager'
        darkImage.setAttribute('fetchpriority', 'high')
      }

      prepareDesktopAssets()
        .then(() => {
          if (!disposed && !destroyed) {
            cleanup = setupDesktopTransition()
            requestAnimationFrame(() => scrollTrigger?.refresh())
          }
        })
        .catch(() => {
          rootElement?.removeAttribute('data-hero-technology-transition')
        })

      return () => {
        disposed = true
        cleanup()
        if (darkImage && originalAssetState) restoreAssetState(darkImage, originalAssetState)
      }
    })
  }

  onMounted(async () => {
    if (!import.meta.client) return

    await nextTick()
    rootElement = rootRef.value
    heroElement = rootElement?.querySelector<HTMLElement>('.luxury-hero') ?? null

    if (!rootElement || !heroElement) return

    let scrollTriggerModule: ScrollTriggerModule

    try {
      scrollTriggerModule = await import('gsap/ScrollTrigger')
    } catch {
      return
    }

    if (destroyed) return

    scrollTrigger = scrollTriggerModule.ScrollTrigger
    gsap.registerPlugin(scrollTrigger)

    if (heroElement.dataset.heroIntro === 'complete') {
      introReady = true
    } else {
      heroElement.addEventListener(INTRO_COMPLETE_EVENT, handleIntroComplete, { once: true })
      window.addEventListener('scroll', handleInitialScroll, { passive: true, once: true })
      if (window.scrollY > 0) requestIntroCompletion()
    }

    initializeResponsiveTransition()
  })

  onBeforeUnmount(() => {
    destroyed = true
    removeReadinessListeners()
    matchMediaContext?.revert()
    scrollTrigger?.getById(TRIGGER_ID)?.kill(true)
    rootElement?.removeAttribute('data-hero-technology-transition')
  })
}
