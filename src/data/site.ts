/**
 * Single source of truth for practice facts.
 *
 * Values marked CONFIRM came from public directory listings, not from the
 * practice. Check each one with the owner before launch (see README).
 */

export const practice = {
  name: 'Baltimore Therapy Center',
  shortName: 'BTC',
  tagline: 'Better relationships. Better you.',
  url: 'https://baltimoretherapycenter.com',
  // CONFIRM: phone, address and hours (directory listings disagree on Baltimore vs Pikesville wording).
  phone: { display: '(443) 598-2821', href: 'tel:+14435982821' },
  address: {
    street: '103 Old Court Road, Suite A',
    locality: 'Pikesville',
    mailingLocality: 'Baltimore',
    region: 'MD',
    postalCode: '21208',
    country: 'US',
  },
  hours: { opens: '09:00', closes: '21:00', label: '9 AM – 9 PM, seven days a week' },
  mapUrl:
    'https://www.google.com/maps/search/?api=1&query=103+Old+Court+Road+Suite+A+Baltimore+MD+21208',
  // CONFIRM with each clinician's licences / compact privileges.
  onlineServiceArea: 'clients located in Maryland',
  responseTime: 'within one business day',
} as const;

/** Rates. CONFIRM: $120 is from a directory listing and may be out of date. */
export const rates = {
  currency: 'USD',
  sessions: [
    { label: 'Individual session', price: 120, note: 'Online or in person' },
    { label: 'Couples or family session', price: 120, note: 'Online or in person' },
    { label: 'Free consultation call', price: 0, note: 'A short call to find the right fit' },
  ],
  slidingScale: true, // CONFIRM availability and how clients ask for it.
  inNetwork: false,
} as const;

/**
 * Trust ribbon. Only facts the practice can stand behind.
 * A star rating is shown only when `rating` is filled in with its source.
 */
export const trust = {
  rating: null as null | { value: number; count: number; source: string; href: string },
  badges: [
    { icon: 'calendar', label: 'Same or next-day appointments' },
    { icon: 'clock', label: 'Evenings & weekends' },
    { icon: 'video', label: 'In person or online' },
    { icon: 'chat', label: 'Free consultation, no obligation' },
  ],
} as const;

/**
 * "As seen on" mentions. Rendered only when verified: true AND href points at
 * the coverage (FTC substantiation; see plan, compliance section).
 */
export const mentions: { name: string; href: string; verified: boolean }[] = [
  { name: 'Fox45', href: '', verified: false },
  { name: "Reader's Digest", href: '', verified: false },
  { name: 'Psychology Today', href: '', verified: false },
  { name: 'WikiHow', href: '', verified: false },
  { name: 'Spotify', href: '', verified: false },
];

export type HubSlug = 'individuals' | 'couples' | 'families' | 'groups' | 'professionals';

export interface Hub {
  slug: HubSlug;
  label: string; // menu label
  cardTitle: string; // "What brings you here?" card
  title: string; // H1
  lede: string;
  intro: string;
  icon: string;
  primary: boolean; // shown as a large card on home
}

export const hubs: Hub[] = [
  {
    slug: 'individuals',
    label: 'Individuals',
    cardTitle: 'Me',
    title: 'Therapy for individuals in Baltimore',
    lede: 'Anxiety, low mood, anger, life changes, or just feeling stuck.',
    intro:
      "Maybe you've been white-knuckling it for a while. Maybe something big just happened. Either way, you don't have to figure it out alone, and you won't just sit there talking in circles.",
    icon: 'person',
    primary: true,
  },
  {
    slug: 'couples',
    label: 'Couples',
    cardTitle: 'Us as a couple',
    title: 'Couples therapy in Baltimore',
    lede: 'Fewer fights, more connection, and a plan you both believe in.',
    intro:
      "If you feel more like roommates than partners, or every conversation turns into the same argument, you're in the right place. We help couples at every stage, from premarital to rebuilding after infidelity.",
    icon: 'heart',
    primary: true,
  },
  {
    slug: 'families',
    label: 'Families',
    cardTitle: 'My family',
    title: 'Family therapy and parent coaching in Baltimore',
    lede: 'Calmer homes, clearer roles, and parents who feel back in charge.',
    intro:
      'Families get stuck in patterns nobody chose. We work with parents, siblings, in-laws and the whole household to change the pattern, not just the symptoms.',
    icon: 'home',
    primary: true,
  },
  {
    slug: 'groups',
    label: 'Groups',
    cardTitle: 'Therapy groups',
    title: 'Therapy groups',
    lede: 'Small, guided groups for people working on the same thing.',
    intro:
      "Sometimes the most helpful thing is hearing \"me too\" from someone who gets it. Our groups are small, structured and led by licensed clinicians.",
    icon: 'users',
    primary: false,
  },
  {
    slug: 'professionals',
    label: 'Professionals',
    cardTitle: 'For professionals',
    title: 'For professionals and organisations',
    lede: 'Supervision, consultation, workplace mediation and therapy for therapists.',
    intro:
      'Clinicians, managers and teams come to us for supervision, consultation and conflict resolution. And yes, therapists need therapists too.',
    icon: 'briefcase',
    primary: false,
  },
];

export const hubBySlug = (slug: string) => hubs.find((h) => h.slug === slug);

export const mainNav = [
  { label: 'Team', href: '/team' },
  { label: 'Rates', href: '/rates' },
  { label: 'Blog', href: '/blog' }, // existing Wix blog; migrates in phase 4
] as const;

export const steps = [
  {
    icon: 'chat',
    title: 'Reach out',
    text: 'Send a short form or call. No health details needed yet.',
  },
  {
    icon: 'calendar',
    title: 'Free consultation',
    text: "A quick call to hear what's going on and match you with the right therapist.",
  },
  {
    icon: 'sparkle',
    title: 'Start feeling better',
    text: 'Book your first session online or in Pikesville, often the same or next day.',
  },
] as const;

export interface Faq {
  q: string;
  a: string;
}

export const generalFaq: Faq[] = [
  {
    q: 'Do you take insurance?',
    a: "We're private pay and not in network with any insurance plan. Many plans reimburse part of the cost as an out-of-network benefit; we give you a monthly superbill to submit, and we're happy to explain how.",
  },
  {
    q: 'How much does therapy cost?',
    a: 'Sessions are $120 and the first consultation call is free. See our rates page for details, including reduced-fee options. You also have the right to a Good Faith Estimate of your expected costs.',
  },
  {
    q: 'Can I do therapy online?',
    a: `Yes. Online sessions are available to ${practice.onlineServiceArea}, because our clinicians are licensed there. In-person sessions are at our Pikesville office.`,
  },
  {
    q: 'What happens in the first session?',
    a: "You talk, we listen, and together you leave with a clear sense of the goal and the plan. No couch required, and you're never locked into anything.",
  },
  {
    q: 'How soon can I be seen?',
    a: 'Often the same or next day, including evenings and weekends.',
  },
];
