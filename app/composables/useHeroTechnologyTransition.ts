import { gsap } from 'gsap'
import { nextTick, onBeforeUnmount, onMounted, type Ref } from 'vue'

const DESKTOP_QUERY = '(min-width: 1025px)'
const TABLET_QUERY = '(min-width: 641px) and (max-width: 1024px)'
const MOBILE_QUERY = '(max-width: 640px)'
const LAYERED_HANDOFF_RUNWAY = 16
const MOBILE_SCROLL_LENGTH = 2.1
const TABLET_SCROLL_LENGTH_PORTRAIT = 1.82
const TABLET_SCROLL_LENGTH_LANDSCAPE = 1.7
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const INTRO_REQUEST_EVENT = 'lumera:hero-transition-request'
const INTRO_COMPLETE_EVENT = 'lumera:hero-intro-complete'
const TRIGGER_ID = 'lumera-hero-technology-transition'
const CINEMATIC_WIDE_STATE_ATTRIBUTE = 'data-cinematic-wide'
const CINEMATIC_WIDE_FALLBACK_EVENT = 'lumera:cinematic-wide-fallback'
const CINEMATIC_WIDE_CLAIM_EVENT = 'lumera:cinematic-wide-claim'
const CINEMATIC_MOBILE_STATE_ATTRIBUTE = 'data-cinematic-mobile'
const CINEMATIC_MOBILE_FALLBACK_EVENT = 'lumera:cinematic-mobile-fallback'
const CINEMATIC_MOBILE_CLAIM_EVENT = 'lumera:cinematic-mobile-claim'

type ScrollTriggerModule = typeof import('gsap/ScrollTrigger')
type ScrollTriggerPlugin = ScrollTriggerModule['ScrollTrigger']

type AssetState = {
  loading: string | null
  fetchPriority: string | null
}

type PreparedTransitionAssets = {
  darkReady: boolean
  bridgeReady: boolean
}

type LayeredTransitionMode = 'mobile' | 'tablet'

type HeroTechnologyTransitionOptions = {
  desktop?: boolean
}

export function useHeroTechnologyTransition(
  rootRef: Ref<HTMLElement | null>,
  options: HeroTechnologyTransitionOptions = {},
) {
  const desktopEnabled = options.desktop ?? true
  let rootElement: HTMLElement | null = null
  let heroElement: HTMLElement | null = null
  let matchMediaContext: gsap.MatchMedia | undefined
  let scrollTrigger: ScrollTriggerPlugin | undefined
  let destroyed = false
  let introReady = false
  let transitionInitialized = false
  let pendingDesktopTechnologyAnchor = false
  let pendingLayeredTechnologyAnchor = false
  let removeTechnologyAnchorListener = () => {}
  let removeCinematicMobileListeners = () => {}

  const cinematicWideOwnsScene = () => (
    document.documentElement.getAttribute(CINEMATIC_WIDE_STATE_ATTRIBUTE) !== 'fallback'
  )

  const cinematicMobileOwnsScene = () => (
    document.documentElement.getAttribute(CINEMATIC_MOBILE_STATE_ATTRIBUTE) !== 'fallback'
  )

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

  const prepareTransitionAssets = async (
    signal?: AbortSignal,
  ): Promise<PreparedTransitionAssets> => {
    if (!rootElement) return { darkReady: false, bridgeReady: false }

    const darkSculpture = rootElement.querySelector<HTMLImageElement>('[data-technology-sculpture]')
    const lightSculpture = rootElement.querySelector<HTMLImageElement>('[data-hero-motion="sculpture"] img')
    const bridgeSculpture = rootElement.querySelector<HTMLImageElement>('[data-hero-transition-bridge]')

    const prepareImage = async (image: HTMLImageElement | null) => {
      if (!image || signal?.aborted) return false

      if (!image.complete) {
        await new Promise<void>((resolve) => {
          const finish = () => {
            image.removeEventListener('load', finish)
            image.removeEventListener('error', finish)
            signal?.removeEventListener('abort', finish)
            resolve()
          }

          image.addEventListener('load', finish, { once: true })
          image.addEventListener('error', finish, { once: true })
          signal?.addEventListener('abort', finish, { once: true })
        })
      }

      if (signal?.aborted) return false
      await image.decode().catch(() => undefined)
      return !signal?.aborted && image.naturalWidth > 0 && image.naturalHeight > 0
    }

    const fontPromise = document.fonts?.ready ?? Promise.resolve()
    const [, , darkReady, bridgeReady] = await Promise.all([
      fontPromise,
      prepareImage(lightSculpture),
      prepareImage(darkSculpture),
      prepareImage(bridgeSculpture),
    ])

    return { darkReady, bridgeReady }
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

  const setupDesktopTransition = (useBridge: boolean): (() => void) => {
    if (!rootElement || !heroElement || !scrollTrigger) return () => {}

    const select = gsap.utils.selector(rootElement)
    const heroContent = select('[data-hero-transition="content"]')
    const lightArt = select('[data-hero-motion="sculpture"]')
    const heroAtmosphere = select('.luxury-hero__atmosphere')
    const transitionAtmosphere = select('[data-hero-transition="atmosphere"]')
    const bridgeLayer = select('[data-hero-transition="bridge"]')
    const bridgeSculpture = select('[data-hero-transition-bridge]')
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
      && (!useBridge || (bridgeLayer.length === 1 && bridgeSculpture.length === 1))

    if (!targetsAreValid) {
      return useBridge ? setupDesktopTransition(false) : () => {}
    }

    const heroContentElement = heroContent[0] as HTMLElement
    const lightArtElement = lightArt[0] as HTMLElement
    const heroAtmosphereElement = heroAtmosphere[0] as HTMLElement
    const transitionAtmosphereElement = transitionAtmosphere[0] as HTMLElement
    const bridgeLayerElement = bridgeLayer[0] as HTMLElement | undefined
    const bridgeSculptureElement = bridgeSculpture[0] as HTMLImageElement | undefined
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
      const timing = useBridge
        ? {
            scrollLength: 2.18,
            haloStart: 0.3,
            haloDuration: 0.42,
            scrimInStart: 0.82,
            scrimInDuration: 0.22,
            scrimOutStart: 1.12,
            scrimOutDuration: 0.2,
            titleStart: 0.88,
            titleDuration: 0.25,
            titleStagger: 0.045,
            titleEase: 'power2.out',
            copyStart: 1.08,
            copyDuration: 0.2,
            copyEase: 'power2.out',
            capabilitiesStart: 1.12,
            capabilitiesDuration: 0.12,
            capabilitiesStagger: 0.04,
            capabilitiesEase: 'power2.out',
          }
        : {
            scrollLength: 1.65,
            haloStart: 0.28,
            haloDuration: 0.36,
            scrimInStart: 0.67,
            scrimInDuration: 0.14,
            scrimOutStart: 0.82,
            scrimOutDuration: 0.18,
            titleStart: 0.72,
            titleDuration: 0.18,
            titleStagger: 0.035,
            titleEase: 'power4.out',
            copyStart: 0.82,
            copyDuration: 0.18,
            copyEase: 'power3.out',
            capabilitiesStart: 0.78,
            capabilitiesDuration: 0.14,
            capabilitiesStagger: 0.04,
            capabilitiesEase: 'power3.out',
          }
      const getScrollDistance = () => heroElement!.offsetHeight * timing.scrollLength
      const getSpacerHeight = () => getScrollDistance() - heroElement!.offsetHeight
      let transitionSceneLocked = false
      let pageShowRefreshFrame = 0

      const applyLayoutCompensation = () => {
        gsap.set(transitionSpacerElement, { height: getSpacerHeight() })
      }

      const getDarkCenter = () => {
        const darkRect = darkSculptureElement.getBoundingClientRect()
        const technologyRect = technologySectionElement.getBoundingClientRect()

        return {
          x: darkRect.left + darkRect.width / 2,
          y: darkRect.top + darkRect.height / 2
            - (transitionSceneLocked ? 0 : technologyRect.top),
        }
      }

      const getLightDestination = () => {
        const lightRect = lightArtElement.getBoundingClientRect()
        const heroRect = heroElement!.getBoundingClientRect()
        const lightX = Number(gsap.getProperty(lightArtElement, 'x')) || 0
        const lightY = Number(gsap.getProperty(lightArtElement, 'y')) || 0
        const lightCenterX = lightRect.left + lightRect.width / 2 - lightX
        const lightCenterY = lightRect.top + lightRect.height / 2 - lightY - heroRect.top
        const darkCenter = getDarkCenter()
        const scale = gsap.utils.clamp(
          0.42,
          0.66,
          (darkSculptureElement.offsetWidth / lightArtElement.offsetWidth) * 1.04,
        )

        return {
          x: darkCenter.x - lightCenterX,
          y: darkCenter.y - lightCenterY,
          scale,
        }
      }

      const applyBridgeGeometry = () => {
        if (!useBridge || !bridgeLayerElement || !bridgeSculptureElement) return

        const darkCenter = getDarkCenter()
        const width = gsap.utils.clamp(
          640,
          940,
          darkSculptureElement.offsetWidth * 1.18,
        )

        gsap.set(bridgeLayerElement, { display: 'block' })
        gsap.set(bridgeSculptureElement, {
          width,
          left: darkCenter.x - width * 0.5025,
          top: darkCenter.y - width * 0.4844,
          transformOrigin: '50.25% 48.44%',
        })
      }

      const getBridgeApproach = () => {
        const lightDestination = getLightDestination()

        return {
          x: -lightDestination.x * 0.14,
          y: -lightDestination.y * 0.1,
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

      if (useBridge && bridgeSculptureElement) {
        animatedTargets.push(bridgeSculptureElement)
      }

      const applyWillChange = () => {
        gsap.set(animatedTargets, { willChange: 'transform,opacity,clip-path' })
      }

      const clearWillChange = () => {
        gsap.set(animatedTargets, { clearProps: 'willChange' })
      }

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
        applyBridgeGeometry()
      }

      const settleTimeline = (progress: 0 | 1) => {
        timeline?.scrollTrigger?.getTween()?.progress(1)
        timeline?.progress(progress)
        clearWillChange()
        clearFixedSceneProperties()
      }

      const handlePageShow = (event: PageTransitionEvent) => {
        if (!event.persisted) return

        cancelAnimationFrame(pageShowRefreshFrame)
        pageShowRefreshFrame = requestAnimationFrame(() => {
          pageShowRefreshFrame = 0
          scrollTrigger?.refresh()
        })
      }

      releaseTransitionScene = () => {
        window.removeEventListener('pageshow', handlePageShow)
        cancelAnimationFrame(pageShowRefreshFrame)
        clearFixedSceneProperties()
      }
      window.addEventListener('pageshow', handlePageShow, { passive: true })
      applyLayoutCompensation()
      applyBridgeGeometry()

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
            applyBridgeGeometry()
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

      if (useBridge && bridgeSculptureElement) {
        timeline
          .to(lightArtElement, {
            opacity: 0,
            duration: 0.32,
            ease: 'sine.inOut',
          }, 0.23)
          .fromTo(bridgeSculptureElement, {
            opacity: 0,
            x: () => getBridgeApproach().x,
            y: () => getBridgeApproach().y,
            scale: 1.055,
            rotation: -0.4,
          }, {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            rotation: 0,
            duration: 0.22,
            ease: 'sine.inOut',
          }, 0.26)
          .to(bridgeSculptureElement, {
            opacity: 0,
            scale: 0.96,
            rotation: 0.3,
            duration: 0.28,
            ease: 'sine.inOut',
          }, 0.48)
          .fromTo(darkSculptureElement, {
            opacity: 0,
          }, {
            opacity: 1,
            duration: 0.28,
            ease: 'sine.inOut',
          }, 0.48)
      } else {
        timeline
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
      }

      timeline
        .fromTo(technologyHaloElement, {
          opacity: 0,
        }, {
          opacity: 1,
          duration: timing.haloDuration,
          ease: 'power1.inOut',
        }, timing.haloStart)
        .fromTo(technologyScrimElement, {
          opacity: 0,
        }, {
          opacity: 0.5,
          duration: timing.scrimInDuration,
          ease: 'power2.out',
        }, timing.scrimInStart)
        .to(technologyScrimElement, {
          opacity: 0,
          duration: timing.scrimOutDuration,
        }, timing.scrimOutStart)
        .fromTo(technologyTitleLines, {
          opacity: 0,
          yPercent: 24,
          clipPath: 'inset(100% 0% 0% 0%)',
        }, {
          opacity: 1,
          yPercent: 0,
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: timing.titleDuration,
          stagger: timing.titleStagger,
          ease: timing.titleEase,
        }, timing.titleStart)
        .fromTo(technologyCopyElement, {
          opacity: 0,
          y: 18,
        }, {
          opacity: 1,
          y: 0,
          duration: timing.copyDuration,
          ease: timing.copyEase,
        }, timing.copyStart)
        .fromTo(technologyCapabilityItems, {
          opacity: 0,
          y: 28,
        }, {
          opacity: 1,
          y: 0,
          duration: timing.capabilitiesDuration,
          stagger: timing.capabilitiesStagger,
          ease: timing.capabilitiesEase,
        }, timing.capabilitiesStart)

      timeline.scrollTrigger?.refresh()
      }, rootElement)
    } catch {
      timeline?.kill()
      context?.revert()
      releaseTransitionScene()
      rootElement.removeAttribute('data-hero-technology-transition')
      return useBridge ? setupDesktopTransition(false) : () => {}
    }

    return () => {
      timeline?.scrollTrigger?.kill(true)
      timeline?.kill()
      context?.revert()
      releaseTransitionScene()
      rootElement?.removeAttribute('data-hero-technology-transition')
    }
  }

  const setupLayeredTransition = (
    mode: LayeredTransitionMode,
    useBridge: boolean,
  ): (() => void) => {
    if (!rootElement || !heroElement || !scrollTrigger) return () => {}

    const isMobile = mode === 'mobile'
    const select = gsap.utils.selector(rootElement)
    const heroContent = select('[data-hero-transition="content"]')
    const lightArt = select('[data-hero-motion="sculpture"]')
    const heroAtmosphere = select('.luxury-hero__atmosphere')
    const transitionAtmosphere = select('[data-hero-transition="atmosphere"]')
    const bridgeLayer = select('[data-hero-transition="bridge"]')
    const bridgeSculpture = select('[data-hero-transition-bridge]')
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
    const technologyCapabilityItems = select('[data-technology-capabilities] > article')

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
      && (!useBridge || (bridgeLayer.length === 1 && bridgeSculpture.length === 1))

    if (!targetsAreValid) {
      return useBridge ? setupLayeredTransition(mode, false) : () => {}
    }

    const heroContentElement = heroContent[0] as HTMLElement
    const lightArtElement = lightArt[0] as HTMLElement
    const heroAtmosphereElement = heroAtmosphere[0] as HTMLElement
    const transitionAtmosphereElement = transitionAtmosphere[0] as HTMLElement
    const bridgeLayerElement = bridgeLayer[0] as HTMLElement | undefined
    const bridgeSculptureElement = bridgeSculpture[0] as HTMLImageElement | undefined
    const transitionSpacerElement = transitionSpacer[0] as HTMLElement
    const technologySectionElement = technologySection[0] as HTMLElement
    const technologyBackdropElement = technologyBackdrop[0] as HTMLElement
    const technologyArtElement = technologyArt[0] as HTMLElement
    const technologyHaloElement = technologyHalo[0] as HTMLElement
    const darkSculptureElement = darkSculpture[0] as HTMLElement
    const technologyScrimElement = technologyScrim[0] as HTMLElement
    const technologyContentElement = technologyContent[0] as HTMLElement
    const technologyIntroductionElement = technologyIntroduction[0] as HTMLElement
    const technologyCopyElement = technologyCopy[0] as HTMLElement
    const technologyCapabilitiesElement = technologyCapabilities[0] as HTMLElement

    rootElement.dataset.heroTechnologyTransition = 'active'
    rootElement.dataset.heroTechnologyMode = mode
    scrollTrigger.getById(TRIGGER_ID)?.kill(true)

    let timeline: gsap.core.Timeline | undefined
    let context: gsap.Context | undefined
    let releaseTransitionScene = () => {}

    try {
      context = gsap.context(() => {
        const currentViewportHeight = () => Math.round(
          window.visualViewport?.height ?? window.innerHeight,
        )
        let stableViewportHeight = currentViewportHeight()
        let stableViewportWidth = window.innerWidth
        let geometryRefreshRequested = false
        let resizeFrame = 0
        let resizeSettleFrame = 0
        let anchorAlignmentFrame = 0
        let transitionSceneLocked = false

        const getScrollDistance = () => {
          if (isMobile) return stableViewportHeight * MOBILE_SCROLL_LENGTH

          const scrollLength = stableViewportWidth > stableViewportHeight
            ? TABLET_SCROLL_LENGTH_LANDSCAPE
            : TABLET_SCROLL_LENGTH_PORTRAIT
          return stableViewportHeight * scrollLength
        }
        const getSpacerHeight = () => Math.max(
          0,
          getScrollDistance() - heroElement!.offsetHeight,
        )

        const applyLayoutCompensation = () => {
          gsap.set(transitionSpacerElement, { height: getSpacerHeight() })
          gsap.set(technologySectionElement, {
            minHeight: stableViewportHeight + LAYERED_HANDOFF_RUNWAY,
          })
        }

        const snapshotGeometry = () => {
          const heroRect = heroElement!.getBoundingClientRect()
          const heroContentRect = heroContentElement.getBoundingClientRect()
          const lightArtRect = lightArtElement.getBoundingClientRect()
          const technologyRect = technologySectionElement.getBoundingClientRect()
          const technologyArtRect = technologyArtElement.getBoundingClientRect()
          const introductionRect = technologyIntroductionElement.getBoundingClientRect()
          const capabilitiesRect = technologyCapabilitiesElement.getBoundingClientRect()

          return {
            heroContent: {
              top: heroContentRect.top - heroRect.top,
              left: heroContentRect.left,
              width: heroContentRect.width,
              height: heroContentRect.height,
            },
            lightArt: {
              top: lightArtRect.top - heroRect.top,
              left: lightArtRect.left,
              width: lightArtRect.width,
              height: lightArtRect.height,
            },
            technologyArt: {
              top: technologyArtRect.top - technologyRect.top,
              left: technologyArtRect.left,
              width: technologyArtRect.width,
              height: technologyArtRect.height,
            },
            technologyIntroduction: {
              top: introductionRect.top - technologyRect.top,
              left: introductionRect.left,
              width: introductionRect.width,
              height: introductionRect.height,
            },
            technologyCapabilities: {
              top: capabilitiesRect.top - technologyRect.top,
              left: capabilitiesRect.left,
              width: capabilitiesRect.width,
              height: capabilitiesRect.height,
            },
            darkCenter: {
              x: technologyArtRect.left + technologyArtRect.width / 2,
              y: technologyArtRect.top - technologyRect.top + technologyArtRect.height / 2,
            },
          }
        }

        let geometry = snapshotGeometry()

        const getLightDestination = () => {
          const scaleRatio = darkSculptureElement.offsetWidth / geometry.lightArt.width
          const isLandscape = stableViewportWidth > stableViewportHeight

          return {
            x: geometry.darkCenter.x
              - (geometry.lightArt.left + geometry.lightArt.width / 2),
            y: geometry.darkCenter.y
              - (geometry.lightArt.top + geometry.lightArt.height / 2),
            scale: isMobile
              ? gsap.utils.clamp(0.72, 0.94, scaleRatio * 0.94)
              : gsap.utils.clamp(
                  isLandscape ? 0.5 : 0.56,
                  isLandscape ? 0.74 : 0.8,
                  scaleRatio * 1.06,
                ),
          }
        }

        const getBridgeApproach = () => {
          const lightDestination = getLightDestination()

          return {
            x: -lightDestination.x * 0.08,
            y: -lightDestination.y * 0.08,
          }
        }

        const applyBridgeGeometry = () => {
          if (!useBridge || !bridgeLayerElement || !bridgeSculptureElement) return

          const width = isMobile
            ? gsap.utils.clamp(420, 600, darkSculptureElement.offsetWidth * 1.35)
            : gsap.utils.clamp(520, 760, darkSculptureElement.offsetWidth * 1.25)

          gsap.set(bridgeLayerElement, {
            position: 'fixed',
            display: 'block',
            inset: 0,
            zIndex: 11,
          })
          gsap.set(bridgeSculptureElement, {
            width,
            left: geometry.darkCenter.x - width * 0.5025,
            top: geometry.darkCenter.y - width * 0.4844,
            transformOrigin: '50.25% 48.44%',
          })
        }

        const clearFixedSceneProperties = () => {
          gsap.set([heroContentElement, lightArtElement], {
            clearProps: 'position,inset,top,right,bottom,left,width,height,maxWidth,margin,zIndex',
          })
          gsap.set([heroAtmosphereElement, transitionAtmosphereElement], {
            clearProps: 'position,inset,top,right,bottom,left,width,height,zIndex',
          })
          gsap.set(technologyBackdropElement, {
            clearProps: 'position,inset,top,right,bottom,left,width,height,zIndex',
          })
          const fixedTechnologyElements = [
            technologyArtElement,
            technologyIntroductionElement,
            technologyCapabilitiesElement,
          ]
          gsap.set(fixedTechnologyElements, {
            clearProps: 'position,inset,top,right,bottom,left,width,height,maxWidth,margin,zIndex',
          })
          gsap.set(technologyContentElement, {
            clearProps: 'zIndex',
          })

          if (bridgeLayerElement) {
            gsap.set(bridgeLayerElement, {
              clearProps: 'position,inset,top,right,bottom,left,width,height,display,zIndex',
            })
          }
          transitionSceneLocked = false
        }

        const lockTransitionScene = () => {
          if (transitionSceneLocked) return

          clearFixedSceneProperties()
          gsap.set([heroAtmosphereElement, transitionAtmosphereElement], {
            position: 'fixed',
            inset: 0,
          })
          gsap.set(heroContentElement, {
            position: 'fixed',
            top: geometry.heroContent.top,
            left: geometry.heroContent.left,
            width: geometry.heroContent.width,
            height: geometry.heroContent.height,
            maxWidth: 'none',
            margin: 0,
            zIndex: 21,
          })
          gsap.set(lightArtElement, {
            position: 'fixed',
            top: geometry.lightArt.top,
            left: geometry.lightArt.left,
            width: geometry.lightArt.width,
            height: geometry.lightArt.height,
            maxWidth: 'none',
            margin: 0,
            zIndex: 10,
          })
          gsap.set(technologyBackdropElement, {
            position: 'fixed',
            inset: 0,
            zIndex: 4,
          })
          gsap.set(technologyArtElement, {
            position: 'fixed',
            top: geometry.technologyArt.top,
            left: geometry.technologyArt.left,
            width: geometry.technologyArt.width,
            height: geometry.technologyArt.height,
            maxWidth: 'none',
            margin: 0,
            zIndex: 11,
          })
          gsap.set(technologyContentElement, {
            zIndex: 21,
          })
          gsap.set(technologyIntroductionElement, {
            position: 'fixed',
            top: geometry.technologyIntroduction.top,
            left: geometry.technologyIntroduction.left,
            width: geometry.technologyIntroduction.width,
            height: geometry.technologyIntroduction.height,
            maxWidth: 'none',
            margin: 0,
            zIndex: 21,
          })
          gsap.set(technologyCapabilitiesElement, {
            position: 'fixed',
            top: geometry.technologyCapabilities.top,
            left: geometry.technologyCapabilities.left,
            width: geometry.technologyCapabilities.width,
            height: geometry.technologyCapabilities.height,
            maxWidth: 'none',
            margin: 0,
            zIndex: 21,
          })
          transitionSceneLocked = true
          applyBridgeGeometry()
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
          ...technologyTitleLines,
          technologyCopyElement,
          ...technologyCapabilityItems,
        ]

        if (useBridge && bridgeSculptureElement) {
          animatedTargets.push(bridgeSculptureElement)
        }

        const applyWillChange = () => {
          gsap.set(animatedTargets, { willChange: 'transform,opacity,clip-path' })
        }

        const clearWillChange = () => {
          gsap.set(animatedTargets, { clearProps: 'willChange' })
        }

        const settleTimeline = (progress: 0 | 1) => {
          timeline?.scrollTrigger?.getTween()?.progress(1)
          timeline?.progress(progress)
          clearWillChange()
          clearFixedSceneProperties()
        }

        const scheduleGeometryRefresh = (force = false) => {
          const widthChanged = Math.abs(window.innerWidth - stableViewportWidth) >= 2
          const refreshPending = resizeFrame !== 0 || resizeSettleFrame !== 0

          if (!force && !widthChanged && !refreshPending) return

          cancelAnimationFrame(resizeFrame)
          cancelAnimationFrame(resizeSettleFrame)
          resizeFrame = requestAnimationFrame(() => {
            resizeFrame = 0
            resizeSettleFrame = requestAnimationFrame(() => {
              resizeSettleFrame = 0
              stableViewportWidth = window.innerWidth
              stableViewportHeight = currentViewportHeight()
              geometryRefreshRequested = true
              scrollTrigger?.refresh()
            })
          })
        }

        const handleViewportResize = () => {
          scheduleGeometryRefresh()
        }

        const handleOrientationChange = () => {
          scheduleGeometryRefresh(true)
        }

        const handlePageShow = (event: PageTransitionEvent) => {
          if (event.persisted) scheduleGeometryRefresh(true)
        }

        releaseTransitionScene = () => {
          window.removeEventListener('resize', handleViewportResize)
          window.removeEventListener('orientationchange', handleOrientationChange)
          window.removeEventListener('pageshow', handlePageShow)
          cancelAnimationFrame(resizeFrame)
          cancelAnimationFrame(resizeSettleFrame)
          cancelAnimationFrame(anchorAlignmentFrame)
          clearFixedSceneProperties()
          gsap.set(technologySectionElement, { clearProps: 'minHeight' })
        }

        window.addEventListener('resize', handleViewportResize, { passive: true })
        window.addEventListener('orientationchange', handleOrientationChange, { passive: true })
        window.addEventListener('pageshow', handlePageShow, { passive: true })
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
            scrub: isMobile ? 0.34 : 0.4,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onRefreshInit: () => {
              if (geometryRefreshRequested) {
                const progress = timeline?.progress() ?? 0
                timeline?.progress(0, true)
                clearFixedSceneProperties()
                geometry = snapshotGeometry()
                applyLayoutCompensation()
                if (progress > 0 && progress < 1) lockTransitionScene()
                timeline?.invalidate().progress(progress, true)
                geometryRefreshRequested = false
                return
              }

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

        if (isMobile) {
        timeline
          .fromTo(technologyBackdropElement, {
            opacity: 0,
          }, {
            opacity: 1,
            duration: 0.48,
          }, 0.07)
          .to(heroContentElement, {
            opacity: 0,
            y: -24,
            scale: 0.995,
            duration: 0.16,
            ease: 'power3.in',
          }, 0.01)
          .to(heroAtmosphereElement, {
            opacity: 0,
            duration: 0.34,
          }, 0.04)
          .to(transitionAtmosphereElement, {
            opacity: 1,
            duration: 0.4,
          }, 0.05)
          .to(lightArtElement, {
            x: () => getLightDestination().x,
            y: () => getLightDestination().y,
            scale: () => getLightDestination().scale,
            rotation: -0.2,
            transformOrigin: '50% 50%',
            duration: 0.38,
            ease: 'power2.inOut',
          }, 0.07)
          .fromTo(darkSculptureElement, {
            scale: 0.92,
            rotation: 0.18,
            transformOrigin: '50% 50%',
          }, {
            scale: 1,
            rotation: 0,
            duration: 0.4,
            ease: 'power2.out',
          }, 0.25)

        if (useBridge && bridgeSculptureElement) {
          timeline
            .to(lightArtElement, {
              opacity: 0,
              duration: 0.28,
              ease: 'sine.inOut',
            }, 0.18)
            .fromTo(bridgeSculptureElement, {
              opacity: 0,
              x: () => getBridgeApproach().x,
              y: () => getBridgeApproach().y,
              scale: 1.04,
              rotation: -0.2,
            }, {
              opacity: 1,
              x: 0,
              y: 0,
              scale: 1,
              rotation: 0,
              duration: 0.18,
              ease: 'sine.inOut',
            }, 0.21)
            .to(bridgeSculptureElement, {
              opacity: 0,
              scale: 0.95,
              rotation: 0.15,
              duration: 0.2,
              ease: 'sine.inOut',
            }, 0.39)
            .fromTo(darkSculptureElement, {
              opacity: 0,
            }, {
              opacity: 1,
              duration: 0.21,
              ease: 'sine.inOut',
            }, 0.4)
        } else {
          timeline
            .to(lightArtElement, {
              opacity: 0,
              duration: 0.29,
              ease: 'sine.inOut',
            }, 0.19)
            .fromTo(darkSculptureElement, {
              opacity: 0,
            }, {
              opacity: 1,
              duration: 0.34,
              ease: 'sine.inOut',
            }, 0.26)
        }

        timeline
          .fromTo(technologyHaloElement, {
            opacity: 0,
          }, {
            opacity: 1,
            duration: 0.3,
            ease: 'power1.inOut',
          }, 0.34)
          .to(darkSculptureElement, {
            opacity: 0.42,
            duration: 0.16,
            ease: 'sine.inOut',
          }, 0.66)
          .fromTo(technologyScrimElement, {
            opacity: 0,
          }, {
            opacity: 1,
            duration: 0.14,
            ease: 'power2.out',
          }, 0.68)
          .fromTo(technologyTitleLines, {
            opacity: 0,
            yPercent: 16,
            clipPath: 'inset(100% 0% 0% 0%)',
          }, {
            opacity: 1,
            yPercent: 0,
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.16,
            stagger: 0.025,
            ease: 'power3.out',
          }, 0.76)
          .fromTo(technologyCopyElement, {
            opacity: 0,
            y: 10,
          }, {
            opacity: 1,
            y: 0,
            duration: 0.15,
            ease: 'power2.out',
          }, 0.81)
          .fromTo(technologyCapabilityItems, {
            opacity: 0,
            y: 22,
          }, {
            opacity: 1,
            y: 0,
            duration: 0.2,
            stagger: 0.11,
            ease: 'power3.out',
          }, 0.98)

        } else {
          timeline
            .fromTo(technologyBackdropElement, {
              opacity: 0,
            }, {
              opacity: 1,
              duration: 0.5,
            }, 0.05)
            .to(heroContentElement, {
              opacity: 0,
              y: -30,
              scale: 0.996,
              duration: 0.18,
              ease: 'power3.in',
            }, 0.01)
            .to(heroAtmosphereElement, {
              opacity: 0,
              duration: 0.36,
            }, 0.04)
            .to(transitionAtmosphereElement, {
              opacity: 1,
              duration: 0.42,
            }, 0.05)
            .to(lightArtElement, {
              x: () => getLightDestination().x,
              y: () => getLightDestination().y,
              scale: () => getLightDestination().scale,
              rotation: -0.3,
              transformOrigin: '50% 50%',
              duration: 0.44,
              ease: 'power2.inOut',
            }, 0.06)
            .fromTo(darkSculptureElement, {
              scale: 0.94,
              rotation: 0.25,
              transformOrigin: '50% 50%',
            }, {
              scale: 1,
              rotation: 0,
              duration: 0.48,
              ease: 'power2.out',
            }, 0.22)

          if (useBridge && bridgeSculptureElement) {
            timeline
              .to(lightArtElement, {
                opacity: 0,
                duration: 0.28,
                ease: 'sine.inOut',
              }, 0.18)
              .fromTo(bridgeSculptureElement, {
                opacity: 0,
                x: () => getBridgeApproach().x,
                y: () => getBridgeApproach().y,
                scale: 1.035,
                rotation: -0.25,
              }, {
                opacity: 1,
                x: 0,
                y: 0,
                scale: 1,
                rotation: 0,
                duration: 0.2,
                ease: 'sine.inOut',
              }, 0.21)
              .to(bridgeSculptureElement, {
                opacity: 0,
                scale: 0.96,
                rotation: 0.18,
                duration: 0.24,
                ease: 'sine.inOut',
              }, 0.39)
              .fromTo(darkSculptureElement, {
                opacity: 0,
              }, {
                opacity: 1,
                duration: 0.25,
                ease: 'sine.inOut',
              }, 0.4)
          } else {
            timeline
              .to(lightArtElement, {
                opacity: 0,
                duration: 0.3,
                ease: 'sine.inOut',
              }, 0.19)
              .fromTo(darkSculptureElement, {
                opacity: 0,
              }, {
                opacity: 1,
                duration: 0.34,
                ease: 'sine.inOut',
              }, 0.27)
          }

          timeline
            .fromTo(technologyHaloElement, {
              opacity: 0,
            }, {
              opacity: 1,
              duration: 0.34,
              ease: 'power1.inOut',
            }, 0.31)
            .to(darkSculptureElement, {
              opacity: 0.46,
              duration: 0.2,
              ease: 'sine.inOut',
            }, 0.66)
            .fromTo(technologyScrimElement, {
              opacity: 0,
            }, {
              opacity: 1,
              duration: 0.2,
              ease: 'power2.out',
            }, 0.66)
            .fromTo(technologyTitleLines, {
              opacity: 0,
              yPercent: 18,
              clipPath: 'inset(100% 0% 0% 0%)',
            }, {
              opacity: 1,
              yPercent: 0,
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.2,
              stagger: 0.035,
              ease: 'power3.out',
            }, 0.72)
            .fromTo(technologyCopyElement, {
              opacity: 0,
              y: 12,
            }, {
              opacity: 1,
              y: 0,
              duration: 0.18,
              ease: 'power2.out',
            }, 0.84)
            .fromTo(technologyCapabilityItems, {
              opacity: 0,
              y: 12,
            }, {
              opacity: 1,
              y: 0,
              duration: 0.12,
              stagger: 0.03,
              ease: 'power3.out',
            }, 0.9)
        }
        timeline.scrollTrigger?.refresh()
        if (pendingLayeredTechnologyAnchor && timeline.scrollTrigger) {
          anchorAlignmentFrame = requestAnimationFrame(() => {
            if (!timeline?.scrollTrigger) return
            pendingLayeredTechnologyAnchor = false
            window.scrollTo({ top: timeline.scrollTrigger.end, behavior: 'auto' })
          })
        }
      }, rootElement)
    } catch {
      timeline?.kill()
      context?.revert()
      releaseTransitionScene()
      rootElement.removeAttribute('data-hero-technology-transition')
      rootElement.removeAttribute('data-hero-technology-mode')
      return useBridge ? setupLayeredTransition(mode, false) : () => {}
    }

    return () => {
      timeline?.scrollTrigger?.kill(true)
      timeline?.kill()
      context?.revert()
      releaseTransitionScene()
      rootElement?.removeAttribute('data-hero-technology-transition')
      rootElement?.removeAttribute('data-hero-technology-mode')
    }
  }

  const initializeResponsiveTransition = () => {
    if (!introReady || transitionInitialized || destroyed || !scrollTrigger) return
    transitionInitialized = true

    matchMediaContext = gsap.matchMedia()
    matchMediaContext.add({
      desktop: DESKTOP_QUERY,
      tablet: TABLET_QUERY,
      mobile: MOBILE_QUERY,
      reduce: REDUCED_MOTION_QUERY,
    }, (context) => {
      const desktop = Boolean(context.conditions?.desktop)
      const tablet = Boolean(context.conditions?.tablet)
      const mobile = Boolean(context.conditions?.mobile)

      if (context.conditions?.reduce || (!desktop && !tablet && !mobile)) return
      if (desktop && !desktopEnabled) return
      if (tablet && cinematicWideOwnsScene()) return
      if (mobile && cinematicMobileOwnsScene()) return

      let disposed = false
      let cleanup = () => {}
      let initializationRefreshFrame = 0
      const assetPreparationController = new AbortController()
      const darkImage = rootElement?.querySelector<HTMLImageElement>('[data-technology-sculpture]')
      const bridgeImage = rootElement?.querySelector<HTMLImageElement>('[data-hero-transition-bridge]')
      const transitionImages = [darkImage, bridgeImage]
        .filter((image): image is HTMLImageElement => Boolean(image))
      const originalAssetStates = transitionImages.map(image => ({
        image,
        state: getAssetState(image),
      }))

      for (const image of transitionImages) {
        image.loading = 'eager'
        image.setAttribute('fetchpriority', 'high')
      }

      const schedulePostInitializationRefresh = (alignDesktopAnchor = false) => {
        cancelAnimationFrame(initializationRefreshFrame)
        initializationRefreshFrame = requestAnimationFrame(() => {
          initializationRefreshFrame = 0
          if (disposed || destroyed) return

          scrollTrigger?.refresh()
          if (!alignDesktopAnchor || !pendingDesktopTechnologyAnchor) return

          const trigger = scrollTrigger?.getById(TRIGGER_ID)
          pendingDesktopTechnologyAnchor = false
          if (trigger) window.scrollTo({ top: trigger.end, behavior: 'auto' })
        })
      }

      prepareTransitionAssets(assetPreparationController.signal)
        .then(({ darkReady, bridgeReady }) => {
          if (disposed || destroyed) return

          if (desktop && darkReady) {
            cleanup = setupDesktopTransition(bridgeReady)
          } else if (tablet && darkReady) {
            cleanup = setupLayeredTransition('tablet', bridgeReady)
          } else if (mobile && darkReady) {
            cleanup = setupLayeredTransition('mobile', bridgeReady)
          } else if (desktop) {
            pendingDesktopTechnologyAnchor = false
          } else if (tablet || mobile) {
            pendingLayeredTechnologyAnchor = false
          }

          schedulePostInitializationRefresh(desktop && darkReady)
        })
        .catch(() => {
          if (disposed || destroyed) return

          if (desktop) pendingDesktopTechnologyAnchor = false
          if (tablet || mobile) pendingLayeredTechnologyAnchor = false
        })

      return () => {
        disposed = true
        assetPreparationController.abort()
        cancelAnimationFrame(initializationRefreshFrame)
        if (desktop) pendingDesktopTechnologyAnchor = false
        if (tablet || mobile) pendingLayeredTechnologyAnchor = false
        cleanup()
        for (const { image, state } of originalAssetStates) {
          restoreAssetState(image, state)
        }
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

    const restartResponsiveTransition = () => {
      if (destroyed) return
      matchMediaContext?.revert()
      matchMediaContext = undefined
      transitionInitialized = false
      initializeResponsiveTransition()
    }
    document.addEventListener(CINEMATIC_WIDE_FALLBACK_EVENT, restartResponsiveTransition)
    document.addEventListener(CINEMATIC_WIDE_CLAIM_EVENT, restartResponsiveTransition)
    document.addEventListener(CINEMATIC_MOBILE_FALLBACK_EVENT, restartResponsiveTransition)
    document.addEventListener(CINEMATIC_MOBILE_CLAIM_EVENT, restartResponsiveTransition)
    removeCinematicMobileListeners = () => {
      document.removeEventListener(CINEMATIC_WIDE_FALLBACK_EVENT, restartResponsiveTransition)
      document.removeEventListener(CINEMATIC_WIDE_CLAIM_EVENT, restartResponsiveTransition)
      document.removeEventListener(CINEMATIC_MOBILE_FALLBACK_EVENT, restartResponsiveTransition)
      document.removeEventListener(CINEMATIC_MOBILE_CLAIM_EVENT, restartResponsiveTransition)
    }

    const handleTechnologyAnchorClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (!target.closest<HTMLAnchorElement>('a[href="#technology"]')) return
      const desktopViewport = desktopEnabled && window.matchMedia(DESKTOP_QUERY).matches
      const layeredViewport = window.matchMedia(MOBILE_QUERY).matches
        || window.matchMedia(TABLET_QUERY).matches
      if (!desktopViewport && !layeredViewport) return
      if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return
      if (window.matchMedia(TABLET_QUERY).matches && cinematicWideOwnsScene()) return
      if (window.matchMedia(MOBILE_QUERY).matches && cinematicMobileOwnsScene()) return
      if (scrollTrigger?.getById(TRIGGER_ID)) return

      if (desktopViewport) pendingDesktopTechnologyAnchor = true
      else pendingLayeredTechnologyAnchor = true
      requestIntroCompletion()
    }

    document.addEventListener('click', handleTechnologyAnchorClick)
    removeTechnologyAnchorListener = () => {
      document.removeEventListener('click', handleTechnologyAnchorClick)
    }

    if (
      window.location.hash === '#technology'
      && !window.matchMedia(REDUCED_MOTION_QUERY).matches
    ) {
      if (desktopEnabled && window.matchMedia(DESKTOP_QUERY).matches) {
        pendingDesktopTechnologyAnchor = true
      } else if (
        (window.matchMedia(MOBILE_QUERY).matches && !cinematicMobileOwnsScene())
        || (window.matchMedia(TABLET_QUERY).matches && !cinematicWideOwnsScene())
      ) {
        pendingLayeredTechnologyAnchor = true
      }
    }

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
    removeTechnologyAnchorListener()
    removeCinematicMobileListeners()
    matchMediaContext?.revert()
    scrollTrigger?.getById(TRIGGER_ID)?.kill(true)
    rootElement?.removeAttribute('data-hero-technology-transition')
    rootElement?.removeAttribute('data-hero-technology-mode')
  })
}
