export interface ClinicLink {
  label: string
  href: string
  external: boolean
}

export interface ClinicLocation {
  name: string
  addressLines: readonly string[]
  directionsUrl: string | null
}

export interface ClinicHours {
  days: string
  times: string
}

export interface ClinicProfile {
  isDemo: boolean
  demoLabel: string
  brand: {
    name: string
    tagline: string
    wordmark: {
      name: string
      descriptor: string
    }
  }
  booking: {
    url: string | null
  }
  phone: {
    display: string
    value: string
  } | null
  email: {
    display: string
    address: string
  } | null
  locations: readonly ClinicLocation[]
  hours: readonly ClinicHours[]
  communicationLinks: readonly ClinicLink[]
  socialLinks: readonly ClinicLink[]
  primaryNavigation: readonly ClinicLink[]
  footerNavigation: readonly ClinicLink[]
}

export const clinicProfile: ClinicProfile = {
  isDemo: true,
  demoLabel: 'DEMONSTRATION CONTACT DETAILS',
  brand: {
    name: 'Lumera Dental',
    tagline: 'Digital precision. Human care.',
    wordmark: {
      name: 'LUMERA',
      descriptor: 'DENTAL',
    },
  },
  booking: {
    url: null,
  },
  phone: {
    display: '+1 (555) 010-2026',
    value: '+15550102026',
  },
  email: {
    display: 'hello@example.com',
    address: 'hello@example.com',
  },
  locations: [
    {
      name: 'Demonstration clinic',
      addressLines: ['100 Example Avenue', 'Sample City'],
      directionsUrl: null,
    },
  ],
  hours: [
    { days: 'Monday — Friday', times: '09:00 — 18:00' },
    { days: 'Saturday', times: 'By appointment' },
  ],
  communicationLinks: [],
  socialLinks: [],
  primaryNavigation: [
    { label: 'TECHNOLOGY', href: '#technology', external: false },
    { label: 'HUMAN CARE', href: '#human-care', external: false },
    { label: 'TREATMENTS', href: '#treatments', external: false },
    { label: 'RESULTS', href: '#smile-transformation', external: false },
    { label: 'CLINIC', href: '#clinic', external: false },
    { label: 'CONTACT', href: '#consultation', external: false },
  ],
  footerNavigation: [
    { label: 'Experience', href: '#experience', external: false },
    { label: 'Technology', href: '#technology', external: false },
    { label: 'Treatments', href: '#treatments', external: false },
    { label: 'Transformation', href: '#smile-transformation', external: false },
    { label: 'Clinic', href: '#clinic', external: false },
    { label: 'Consultation', href: '#consultation', external: false },
  ],
}
