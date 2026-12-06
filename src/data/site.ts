/**
 * Single source of truth for practice facts, navigation, services and team.
 * Everything here is taken from the live baltimoretherapycenter.com pages
 * (captured December 2026) so the rebuild stays true to the original.
 */
import type { ImageMetadata } from 'astro';
import { getCollection } from 'astro:content';
import redirectsFile from '../../public/_redirects?raw';
import { follow, parseRedirects, tagHref } from '@/lib/urls.mjs';
import serviceText from './service-text.json';

const images = import.meta.glob<{ default: ImageMetadata }>('/src/assets/site/*', { eager: true });
/** Original site image by file name (src/assets/site). Throws at build time if missing. */
export function img(file: string): ImageMetadata {
  const m = images[`/src/assets/site/${file}`];
  if (!m) throw new Error(`Missing image: ${file}`);
  return m.default;
}

export const practice = {
  name: 'Baltimore Therapy Center',
  tagline: 'Counseling for individuals, couples & families',
  url: 'https://www.baltimoretherapycenter.com',
  phone: { display: '(443) 598-2821', href: 'tel:+14435982821', schema: '+1-443-598-2821' },
  email: 'info@baltimoretherapycenter.com',
  address: {
    line1: '103 Old Court Rd # A',
    line2: 'Pikesville, MD 21208',
    street: '103 Old Court Rd, Suite A',
    locality: 'Pikesville',
    region: 'MD',
    postalCode: '21208',
    country: 'US',
  },
  hours: { opens: '09:00', closes: '21:00', label: 'Open 9 AM - 9 PM Sun-Sat' },
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=Baltimore+Therapy+Center+103+Old+Court+Rd+Pikesville+MD+21208',
  social: [
    { label: 'Facebook', href: 'https://www.facebook.com/BaltimoreTherapyCenter', icon: 'facebook.png' },
    { label: 'X', href: 'https://x.com/ThingsCanBeDiff', icon: 'x.png' },
    { label: 'Instagram', href: 'https://www.instagram.com/baltimoretherapy/', icon: 'instagram.png' },
    { label: 'YouTube', href: 'https://www.youtube.com/@Baltimoretherapycenter', icon: 'youtube.png' },
  ],
  /** HIPAA-capable form the practice already uses (Jotform). */
  contactForm: 'https://form.jotform.com/220646023038043',
} as const;

/**
 * Pages rebuilt in this project. Links to any other path go to the live site
 * until that page is migrated, so navigation never dead-ends.
 */
const built = new Set([
  '/', '/couples-counseling-baltimore', '/staff', '/rates-payments', '/contact', '/faq', '/good-faith-estimate',
  '/testimonials', '/policies-forms', '/blog', '/forms/dss-referral',
  // Every service page that has a data file in src/data/services/ (rendered by src/pages/[service].astro).
  ...Object.keys(import.meta.glob('./services/*.json')).map((f) => '/' + f.slice('./services/'.length, -'.json'.length)),
  // Imported articles (src/content/): blog posts sit at the root, as on Wix.
  ...(await getCollection('blog')).flatMap((p) => [`/${p.id}`, ...p.data.tags.map(tagHref)]),
  ...(await getCollection('blogposts')).map((p) => `/blogposts/${p.id}`),
  ...(await getCollection('legal')).map((p) => `/legal/${p.id}`),
]);
const live = 'https://www.baltimoretherapycenter.com';
/** Old addresses (public/_redirects), so links go straight to the final page. */
const redirects = parseRedirects(redirectsFile);
/** A link to a page of the site: rebuilt pages stay here; the rest go to the live site until rebuilt. */
export const href = (path: string) => {
  if (path.startsWith('/#') || path.startsWith('/_files/')) return path;
  const to = follow(redirects, path);
  if (/^https?:/.test(to) || to.startsWith('/_files/')) return to;
  return built.has(to.replace(/[?#].*$/s, '')) ? to : `${live}${to}`;
};
export const isBuilt = (path: string) => built.has(follow(redirects, path));

/** Trust ribbon: same five badges and icons as the original. */
export const trustBadges = (who = 'clients') => [
  { icon: 'people.avif', label: `Thousands of ${who} helped`, w: 26 },
  { icon: 'stars.avif', label: '5 Stars on Google!', w: 40 },
  { icon: 'calendar.avif', label: 'Same Day & Next Day Appointments Available', w: 20 },
  { icon: 'clock.avif', label: 'Weekend & Evening Options', w: 22 },
  { icon: 'computer.avif', label: 'Online & In-Person Appointments', w: 24 },
];

/** "As Seen On" logos, in the original order. Verify each mention before launch. */
export const mentions = [
  ['wp.avif', 'The Washington Post'], ['2-fox45.avif', 'FOX45 News'], ['3-nih.avif', 'National Institutes of Health'],
  ['5-reader-s-digest.avif', "Reader's Digest"], ['14-wikihow.avif', 'wikiHow'], ['6-spotify.avif', 'Spotify'],
  ['4-psychology-today.avif', 'Psychology Today'], ['7-baltimore-insider.avif', 'Baltimore Insider'],
  ['8-yahoo-life.avif', 'Yahoo Life'], ['9-psychotherapy-net.avif', 'Psychotherapy.net'], ['10-marriage.avif', 'Marriage.com'],
  ['11-baltimore-style.avif', 'Baltimore Style'], ['13-choosingtherapy.avif', 'Choosing Therapy'],
  ['12-authority-magazine.avif', 'Authority Magazine'],
] as const;

export interface Service { title: string; menu: string; slug: string; image: string; text: string }
const s = (title: keyof typeof serviceText, menu: string, slug: string, image: string): Service => ({
  title, menu, slug: `/${slug}`, image, text: serviceText[title],
});

/** "What We Do" menu and the home page "Our Services" tabs share this list. */
export const serviceGroups: { id: string; label: string; services: Service[] }[] = [
  { id: 'individuals', label: 'For Individuals', services: [
    s('Individual Therapy', 'Individual Therapy', 'individual-therapy-baltimore', 'img.jpg'),
    s('Therapy for Anxiety', 'Anxiety', 'anxiety-therapy-baltimore', 'therapy-for-anxiety-jpg.jpg'),
    s('Therapy for Depression', 'Depression', 'depression-therapy-baltimore', 'therapy-for-depression-jpg.jpg'),
    s('Life Coaching', 'Life Coaching', 'life-coach-baltimore', 'life-coaching-jpg.jpg'),
    s('Anger Management', 'Anger Management', 'anger-management-baltimore', 'anger-management-jpg.jpg'),
    s('Adoption Counseling', 'Adoption', 'adoption-counseling-baltimore', 'adoption-counseling-jpg.jpg'),
    s('Addiction Counseling', 'Addiction', 'addiction-counseling-baltimore', 'addiction-counseling-jpg.jpg'),
    s('Dating Coaching', 'Dating Coaching', 'dating-coaching-baltimore', 'dating-coaching-jpg.jpg'),
    s('Emotional Support Animal (ESA) Letters', 'ESA Letters', 'emotional-support-animal-letters-baltimore', 'emotional-support-animal-esa-letters-jpg.jpg'),
    s('Psychological Evaluations for Bariatric Surgery', 'Bariatric Evaluations', 'psychological-evaluations-bariatric-surgery-baltimore', 'psychological-evaluations-for-bariatric-.jpg'),
  ] },
  { id: 'couples', label: 'For Couples', services: [
    s('Marriage & Couples Counseling', 'Marriage & Couples Counseling', 'couples-counseling-baltimore', 'marriage-couples-counseling-jpg.jpg'),
    s('Infidelity Counseling', 'Infidelity', 'infidelity-counseling-baltimore', 'infidelity-counseling-jpg.jpg'),
    s('Premarital Counseling', 'Premarital', 'premarital-counseling-baltimore', 'premarital-counseling-jpg.jpg'),
    s('Co-Parenting Therapy', 'Co-Parenting Therapy', 'coparenting-counseling-baltimore', 'co-parenting-therapy-jpg.jpg'),
    s('Long-Distance Relationships', 'Long-Distance', 'long-distance-relationships', 'long-distance-relationships-jpg.jpg'),
  ] },
  { id: 'families', label: 'For Families', services: [
    s('Family Therapy', 'Family Therapy', 'family-therapy-baltimore', 'family-therapy-jpg.jpg'),
    s('Sibling Therapy', 'Sibling Therapy', 'sibling-therapy-baltimore', 'sibling-therapy-jpg.jpg'),
    s('Parent Coaching', 'Parent Coaching', 'parent-coaching-baltimore', 'parent-coaching-jpg.jpg'),
    s('Help With the In-Laws', 'Help With the In-Laws', 'parents-in-laws-baltimore', 'help-with-the-in-laws-jpg.jpg'),
    s('Parenting Classes', 'Parenting Classes', 'parenting-classes-baltimore', 'parenting-classes-jpg.jpg'),
  ] },
  { id: 'groups', label: 'For Groups', services: [
    s('Friendship Therapy', 'Friendship Therapy', 'friendship-therapy-baltimore', 'friendship-therapy-jpg.jpg'),
    s('Keep the Change Post-AIP Group', 'Keep the Change Post-AIP Group', 'keep-the-change-post-aip-group', 'keep-the-change-post-aip-group-jpg.jpg'),
    s('Practical Home Management', 'Practical Home Management', 'home-management-baltimore', 'practical-home-management-jpg.jpg'),
    s('Workplace Mediation', 'Workplace Mediation', 'workplace-mediation-baltimore', 'workplace-mediation-jpg.jpg'),
  ] },
  { id: 'professionals', label: 'For Professionals', services: [
    s('Supervision & Consultation', 'Supervision & Consultation', 'supervision-and-consultation', 'supervision-consultation-jpg.jpg'),
    s('Webinars', 'Webinars', 'webinars', 'webinars-jpg.jpg'),
    s('Therapy for Therapists', 'Therapy for Therapists', 'therapy-for-therapists', 'therapy-for-therapists-jpg.jpg'),
  ] },
];

/** "What We Do" mega menu: names, order and icons exactly as on the live site's menu. */
export const whatWeDoMenu: { label: string; icon: string; iconW: number; items: { label: string; path: string }[] }[] = [
  { label: 'For Individuals', icon: 'menu-individuals.png', iconW: 32, items: [
    { label: 'Individual Therapy', path: '/individual-therapy-baltimore' },
    { label: 'Therapy for Anxiety', path: '/anxiety-therapy-baltimore' },
    { label: 'Therapy for Depression', path: '/depression-therapy-baltimore' },
    { label: 'Life Coaching', path: '/life-coach-baltimore' },
    { label: 'Anger Management', path: '/anger-management-baltimore' },
    { label: 'Adoption Counseling', path: '/adoption-counseling-baltimore' },
    { label: 'Addiction Counseling', path: '/addiction-counseling-baltimore' },
    { label: 'Dating Coaching', path: '/dating-coaching-baltimore' },
    { label: 'Emotional Support Animal (ESA) Letters', path: '/emotional-support-animal-letters-baltimore' },
    { label: 'Psychological Evaluations For Bariatric Surgery', path: '/psychological-evaluations-bariatric-surgery-baltimore' },
    { label: 'Other Services', path: '/other-services' },
  ] },
  { label: 'For Couples', icon: 'menu-couples.png', iconW: 32, items: [
    { label: 'Marriage & Couples Counseling', path: '/couples-counseling-baltimore' },
    { label: 'Infidelity: Recovering from Betrayal', path: '/infidelity-counseling-baltimore' },
    { label: 'Premarital Counseling', path: '/premarital-counseling-baltimore' },
    { label: 'Co-Parenting Counseling', path: '/coparenting-counseling-baltimore' },
    { label: 'Long-Distance Relationships', path: '/long-distance-relationships' },
  ] },
  { label: 'For Families', icon: 'menu-families.png', iconW: 32, items: [
    { label: 'Family Therapy', path: '/family-therapy-baltimore' },
    { label: 'Sibling Therapy', path: '/sibling-therapy-baltimore' },
    { label: 'Parent Coaching', path: '/parent-coaching-baltimore' },
    { label: 'Help With the In-Laws', path: '/parents-in-laws-baltimore' },
    { label: 'Parenting Classes', path: '/parenting-classes-baltimore' },
  ] },
  { label: 'For Groups', icon: 'menu-groups.png', iconW: 32, items: [
    { label: 'Friendship Therapy', path: '/friendship-therapy-baltimore' },
    { label: 'Keep the Change Post-AIP Group', path: '/keep-the-change-post-aip-group' },
    { label: 'Practical Home Management', path: '/home-management-baltimore' },
    { label: 'Workplace Mediation', path: '/workplace-mediation-baltimore' },
  ] },
  { label: 'For Professionals', icon: 'menu-professionals.png', iconW: 16, items: [
    { label: 'Supervision & Consultation', path: '/supervision-and-consultation' },
    { label: 'Webinars', path: '/webinars' },
    { label: 'Therapy for Therapists', path: '/therapy-for-therapists' },
    { label: "We're hiring!", path: '/careers' },
  ] },
];

export const aboutMenu = [
  { label: 'Our Team', path: '/staff' },
  { label: 'Testimonials', path: '/testimonials' },
  { label: 'Rates & Payments', path: '/rates-payments' },
  { label: 'FAQ', path: '/faq' },
  { label: 'Policies & Forms', path: '/policies-forms' },
  { label: 'Our Office', path: '/our-office' },
  { label: 'Directions', path: '/directions' },
  { label: 'Contact Us', path: '/contact' },
];

export const quickLinks = [
  { label: 'Home', path: '/' },
  { label: 'FAQs', path: '/faq' },
  { label: 'Rates & Payments', path: '/rates-payments' },
  { label: 'Our Team', path: '/staff' },
  { label: 'Blog', path: '/blog' },
  { label: 'Intake Form', path: '/intake' },
  { label: 'Contact Us', path: '/contact' },
];

export interface Clinician {
  first: string;
  name: string;
  credentials: string;
  photo: string;
  license?: string;
  online: boolean;
  inPerson: boolean;
  times: string;
  rate: number;
  bio: string[];
  note?: string;
  helpWith: { label: string; path?: string }[];
}

/** Our Team, in the original order. Rates from /rates-payments. */
export const team: Clinician[] = [
  {
    first: 'Raffi', name: 'Raffi Bilek', credentials: 'LCSW-C', photo: 'raffi-bilek-lcsw-c.png', license: '19554',
    online: true, inPerson: true, times: 'Mornings, Afternoons', rate: 200,
    bio: [
      'Raffi is the Relationship Fixer you need if your relationship is in need of support, or even if it’s on the brink of collapse. He has saved couples from major crises like imminent divorce and infidelity, and has boosted couples with frustrating communication problems or exasperating repeated arguments.',
      'He’s been called Baltimore’s marriage whisperer and the Baltimore infidelity therapist.',
      'If you are looking to repair a broken relationship or revitalize a pretty good one, you need to talk to Raffi.',
      'Raffi is Canadian by birth and comedic by choice. He’s been a counselor for over a decade, but also has a computer science degree from Brown University. Raffi speaks English, Hebrew, French and Spanish. He enjoys playing Scrabble and Bananagrams and telling good (and bad) jokes. He loves his wife, but wishes she got more of his jokes.',
    ],
    helpWith: [
      { label: 'Couples counseling for dating, engaged, or married partners', path: '/couples-counseling-baltimore' },
      { label: 'Infidelity', path: '/infidelity-counseling-baltimore' },
      { label: 'Family conflict', path: '/family-therapy-baltimore' },
      { label: 'Workplace & social relationships' },
      { label: 'Personal growth' },
    ],
  },
  {
    first: 'Caitlin', name: 'Caitlin Chana Hill', credentials: 'M.S.', photo: 'caitlin-hill.jpg',
    online: true, inPerson: true, times: 'Mornings, Afternoons', rate: 200,
    bio: [
      'Caitlin will help you get your head on straight.',
      'Are you dating the right guy? Are you managing your kids right? Are you being the person you want to be? She’ll help you get some answers. Trying to get your anger under control? She’s got a plan.',
      'People find Caitlin to be compassionate, caring, and super helpful in sorting things out in their head and in their life. If you’re looking to see changes in your life, Caitlin will coach you in the right direction and hold your hand along the way.',
      'Caitlin knows abandonment issues – she was abandoned in a hotel in South Korea at the age of 1 and sent to an orphanage. She was adopted by an American family who raised her to be honest, compassionate, and independent. She spent many years studying abroad, after which she returned to the states to settle down with a husband and 4 kids. She really likes chocolate cake, but possibly not as much as she likes tea.',
    ],
    note: 'Note: Caitlin does not provide psychotherapy. She offers personal and relationship coaching with a sensitive and effective approach.',
    helpWith: [
      { label: 'Parents & adult children' },
      { label: 'Relationship doubts/challenges' },
      { label: 'Difficult partner who won’t come to counseling' },
      { label: 'Adoption issues', path: '/adoption-counseling-baltimore' },
      { label: 'Anger management', path: '/anger-management-baltimore' },
    ],
  },
  {
    first: 'Corinne', name: 'Corinne Huntington', credentials: 'LCPC', photo: 'corinne-2026-png.png', license: 'LC9425',
    online: true, inPerson: false, times: 'Mornings, Afternoons, Evenings', rate: 160,
    bio: [
      'Corinne knows families.',
      'Building connections is what she does. Whether it’s trouble in a marriage, challenges in parenting (and who doesn’t have those?), or wider family issues, Corinne’s 20 years in the field has given her the skills and experience needed to help families thrive, and to repair relationships within and between families.',
      'Corinne will help you get the fights out of the way, get the kids under control, and get the connection back.',
      'Corinne is also a hiking enthusiast and a big fan of animals. All animals!',
    ],
    helpWith: [
      { label: 'Marriage & relationships', path: '/couples-counseling-baltimore' },
      { label: 'Parenting', path: '/parent-coaching-baltimore' },
      { label: 'Family issues', path: '/family-therapy-baltimore' },
      { label: 'Co-parenting & divorce', path: '/coparenting-counseling-baltimore' },
      { label: 'Learning & behavioral disorders' },
      { label: 'Anxiety & depression' },
    ],
  },
  {
    first: 'Sheryl', name: 'Sheryl Lopin', credentials: 'LCSW-C', photo: '320x400-png.png', license: '32375',
    online: true, inPerson: true, times: 'Mornings, Afternoons', rate: 160,
    bio: [
      'For folks who are feeling a little weighed down by life – Sheryl is here to pick you up.',
      'You have potential. You have strengths. Sheryl knows how to spot them and use them to help you live the life you really want - even if your life has taken you to some pretty low places.',
      'She’ll draw on various therapeutic approaches to make sure you’re not getting one-size-fits-all treatment, as well as other relevant fields – from fiction writings on dysfunctional relationships to media analyzing the role of quantum physics in affecting positivity vs. negativity in our daily lives.',
      'Sheryl has worked in schools with adolescents and their mental health concerns, in community mental health centers, and in the trenches with people struggling with substance abuse. So there’s not a lot that fazes her.',
      'Sheryl’s broad approach extends to her taste in music as well – she counts among her favorite artists Andrea Bocelli, U2 and Pink!',
    ],
    helpWith: [
      { label: 'Substance abuse', path: '/addiction-counseling-baltimore' },
      { label: 'Life in recovery' },
      { label: 'Relationship issues' },
      { label: 'Depression', path: '/depression-therapy-baltimore' },
      { label: 'Anxiety', path: '/anxiety-therapy-baltimore' },
    ],
  },
  {
    first: 'Jazmone', name: 'Jazmone Wilkerson', credentials: 'LCPC', photo: 'jazmone-png.png',
    online: true, inPerson: true, times: 'Evenings, Weekends', rate: 160,
    bio: [
      'Jazmone sees the big picture.',
      'With nearly a decade of counseling experience grounded in an equity-centered approach, Jazmone is passionate about helping individuals, couples, children, and families navigate life’s challenges with compassion, authenticity, and practical support. She provides a supportive environment where clients feel heard, empowered, and equipped to make meaningful change.',
      'Jazmone also brings more than 20 years of experience working directly with youth with disabilities, giving her a deep understanding of the diverse needs of children, adolescents, and their families. Beyond her clinical work, Jazmone serves as a Senior Lecturer, preparing the next generation of Clinical Mental Health Counselors with the knowledge, skills, and ethical foundation needed to make a lasting impact in their communities.',
      'As the proud parent of two young children, ages 3 and 5, Jazmone understands firsthand that sometimes life is simply “lifing” and we all need a safe space sometimes to just be. She knows firsthand that balancing relationships, friendships, parenting, careers, and personal well-being isn’t always easy, and she believes everyone deserves a compassionate space where they can find support, healing, and hope.',
    ],
    helpWith: [
      { label: 'Couples counseling', path: '/couples-counseling-baltimore' },
      { label: 'Family therapy', path: '/family-therapy-baltimore' },
      { label: 'Children/adolescent issues' },
      { label: 'Substance abuse', path: '/addiction-counseling-baltimore' },
      { label: 'Neurodivergence (Autism/ASD, ADD/ADHD)' },
    ],
  },
  {
    first: 'Abbie', name: 'Abbie Taylor', credentials: 'LCSW-C', photo: 'abbie-2026-png.png', license: '15541',
    online: true, inPerson: false, times: 'Afternoons, Evenings, Weekends', rate: 140,
    bio: [
      'Abbie handles tough situations.',
      'Trauma? Cutting? Out-of-control kids? No problem. Drug problem? Mood disorder? Family/relationship problems? She can help.',
      'Abbie has over 15 years of counseling and mental health experience in a variety of settings. She works with children, adolescents and adults providing individual, couples and family therapy. Abbie is always amazed by the strength of the human spirit, and loves seeing clients succeed in accomplishing their goals. She empowers clients and helps them to grow, heal and recover from difficult experiences.',
      'In her spare time, you can find Abbie doing yoga. She loves fitness almost as much as she loves dessert.',
    ],
    helpWith: [
      { label: 'Relationship/family problems' },
      { label: 'Mood disorders' },
      { label: 'Trauma' },
      { label: 'Conduct & Oppositional Defiant Disorders' },
      { label: 'Parenting', path: '/parent-coaching-baltimore' },
      { label: 'Self-esteem & body image issues' },
    ],
  },
  {
    first: 'Lucia', name: 'Lucia Campos', credentials: 'LCSW-C', photo: 'lucia-campos-lcsw-c.png', license: '22376',
    online: true, inPerson: false, times: 'Mornings, Afternoons', rate: 140,
    bio: [
      'Need help figuring yourself out? Lucia can help.',
      'If you’re stuck in a rut, or stuck in a cycle, or just plain stuck, Lucia will help you navigate what’s going on inside your head so that you can become the person you know you were meant to be.',
      'You don’t have to struggle with emotional suffering, with confusion, with discomfort in your own skin. Lucia can guide you through those challenges and out to emotional health, comfort, and clarity.',
      'Lucia is passionate about social justice, enthusiastic about tennis, basketball, and the beach, and finds anything by the water relaxing.',
    ],
    helpWith: [
      { label: 'Anxiety', path: '/anxiety-therapy-baltimore' },
      { label: 'Depression', path: '/depression-therapy-baltimore' },
      { label: 'Social & professional relationships' },
      { label: 'Assertiveness' },
      { label: 'Identity' },
    ],
  },
  {
    first: 'Mia', name: 'Mia Rhodes', credentials: 'CAC-AD', photo: 'mia-rhodes.png', license: 'AC0389',
    online: true, inPerson: true, times: 'Evenings', rate: 140,
    bio: [
      'Mia is passionate about helping people out of tough situations.',
      'She’s worked with adolescents and adults struggling with substance abuse. She’s worked with homicide survivors and with the chronically mentally ill. She’s worked in homeless shelters and residential care settings.',
      'In short, she’s no stranger to challenging problems.',
      'Mia also serves families in various capacities, including providing healthy relationship workshops and counseling, employment skills training, church ministry, and more.',
      'She loves spending quality time with her husband, hosting family gatherings, traveling, walking and enjoying being a grandmother.',
    ],
    helpWith: [
      { label: 'Relationship skills' },
      { label: 'Family issues', path: '/family-therapy-baltimore' },
      { label: 'Anger management', path: '/anger-management-baltimore' },
      { label: 'Substance use', path: '/addiction-counseling-baltimore' },
      { label: 'Life skills' },
    ],
  },
];

/** Rates page lists providers in this order. */
export const rateOrder = ['Raffi', 'Caitlin', 'Corinne', 'Jazmone', 'Sheryl', 'Abbie', 'Lucia', 'Mia'];

/** Point links to the old site at the rebuilt page (or keep them on the live site until it exists). */
const oldSite = /^https?:\/\/(?:www\.)?baltimoretherapycenter\.com/;
export const localUrl = (url: string) => {
  if (!oldSite.test(url)) return url;
  const path = url.replace(oldSite, '').replace(/[?#].*$/, '').replace(/\/$/, '') || '/';
  // The practice's PDFs are copied to public/_files/ugd/, at the same paths as on Wix.
  if (path.startsWith('/_files/')) return path;
  return href(path);
};
/** Same for every link inside a run of HTML; links to other sites get rel="noopener". */
export const localLinks = (html: string) =>
  html.replace(/<a href="([^"]*)"/g, (_, url: string) => {
    const to = localUrl(url);
    return /^https?:/.test(to) && !oldSite.test(to) ? `<a href="${to}" rel="noopener"` : `<a href="${to}"`;
  });
