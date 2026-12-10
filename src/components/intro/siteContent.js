/*
 * Business content for the marketing site, taken from the live site
 * (montecielogarden.com) on 2026-12-10. The live site gives names but no
 * descriptions for most products and services; the `body` copy marked DRAFT
 * is written for this site and should be confirmed by the sales office.
 */

export const BRAND = {
  name: 'Monte Cielo Eternal Garden',
  short: 'Monte Cielo',
  sub: 'Eternal Garden',
  tagline: 'Where your loved ones are always treasured.',
  company: 'Biocielo Realty & Development Corporation',
};

export const CONTACT = {
  office: {
    label: 'Sales & booking office',
    lines: ['JMP2 Building, Aparente Street', 'Barangay City Heights', 'General Santos City'],
  },
  phones: [
    { label: 'Mobile', display: '0947 993 6918', tel: '+639479936918' },
    { label: 'Mobile', display: '0908 812 9587', tel: '+639088129587' },
    { label: 'Landline', display: '(083) 552-6979', tel: '+63835526979' },
  ],
  email: 'sales.marketing@montecielogarden.com',
  website: 'www.montecielogarden.com',
};

/** The memorial park itself (confirmed against satellite imagery). */
export const PARK = {
  label: 'Memorial park grounds',
  lat: 6.164010639564932,
  lng: 125.14402324342278,
  city: 'General Santos City',
};

export const DIRECTIONS = {
  google: `https://www.google.com/maps/dir/?api=1&destination=${PARK.lat},${PARK.lng}`,
  waze: `https://waze.com/ul?ll=${PARK.lat},${PARK.lng}&navigate=yes`,
  embed: `https://maps.google.com/maps?q=${PARK.lat},${PARK.lng}&t=k&z=17&output=embed`,
};

/* Current promos, from the Instagram posts of 2026-12-07 (Dgov-YzH2RG) and 2026-12-09 (Dgtgc9aN9fT).
   The promo bar and carousel slide hide themselves once `endsAt` has passed (Philippine time);
   replace this block when the next promo is announced. */
export const PROMO = {
  badge: '20% off',
  eyebrow: 'December to Remember · until Dec 20',
  title: '20% off all memorial lots',
  text: '20% off all memorial lots, low-end to high-end, on spot cash payment until December 20.',
  short: '20% off all lots · spot cash',
  body: 'Spot cash payment only, December 7–20, 2026. Visiting the Paskong Heneral Bazaar at SM City General Santos? Reserve a lawn lot at our booth for just ₱150, December 9–20.',
  cta: 'Avail now',
  endsAt: '2026-12-21T00:00:00+08:00',
};

export const isPromoActive = (now = Date.now()) => now < Date.parse(PROMO.endsAt);

/* `live` ties a product to the 3D directory's real inventory. */
export const PRODUCTS = [
  {
    id: 'lawn-lot',
    name: 'Lawn Lot',
    body: 'A turf plot along the tree-lined avenues — the simplest way to secure a resting place. Every open lot is listed live in the 3D directory.',
    live: 'lawn',
    icon: 'lawn',
  },
  { id: 'mini-garden', name: 'Mini Garden', body: 'An intimate private garden plot for a small family memorial.', icon: 'sprout' }, // DRAFT
  { id: 'garden', name: 'Garden', body: 'A larger landscaped family garden, with room for generations to rest together.', icon: 'tree' }, // DRAFT
  { id: 'mini-mausoleum', name: 'Mini-Mausoleum', body: 'A compact, roofed family memorial that offers shelter and privacy.', icon: 'house' }, // DRAFT
  { id: 'mausoleum', name: 'Mausoleum', body: 'A private family mausoleum — a lasting monument to your family’s legacy.', icon: 'temple' }, // DRAFT
  {
    id: 'columbary-vault',
    name: 'Columbary Vault',
    body: 'An individual vault for cremated remains in the standing columbarium walls. Browse every vault live in 3D.',
    live: 'niche',
    icon: 'wall',
  },
  { id: 'community-vault', name: 'Community Vault', body: 'A dignified shared vault — a respectful and more affordable option.', icon: 'vault' }, // DRAFT
  { id: 'urns', name: 'Urns', body: 'Urns to keep and honor a loved one’s ashes, at home or in a vault.', icon: 'urn' }, // DRAFT
];

export const SERVICES = [
  {
    id: 'human-cremation',
    name: 'Human Cremation',
    body: 'Respectful cremation handled with care, with guidance for the family at every step.', // DRAFT
  },
  {
    id: 'pet-cremation',
    name: 'Pet Cremation',
    body: 'Compassionate pet cremation services, providing a dignified and respectful farewell for your beloved pets.',
  },
  {
    id: 'interment',
    name: 'Interment',
    body: 'Lawn lot and community vault interments, arranged by our grounds team.', // DRAFT
  },
  {
    id: 'e-libing',
    name: 'E-Libing',
    body: 'Share precious moments and honor your loved ones, even from afar — family abroad can join the service online.',
    featured: true,
  },
];

/* Options of the live site's "Book with us" form, plus the products and services above. */
export const BOOKING_OPTIONS = [
  { id: 'lawn-lot', label: 'Lawn Lot' },
  { id: 'mini-garden', label: 'Mini Garden' },
  { id: 'garden', label: 'Garden' },
  { id: 'mini-mausoleum', label: 'Mini-Mausoleum' },
  { id: 'mausoleum', label: 'Mausoleum' },
  { id: 'columbary-vault', label: 'Columbary Vault' },
  { id: 'community-vault', label: 'Community Vault' },
  { id: 'urns', label: 'Urns' },
  { id: 'human-cremation', label: 'Human Cremation' },
  { id: 'pet-cremation', label: 'Pet Cremation' },
  { id: 'lawn-lot-interment', label: 'Lawn Lot Interment' },
  { id: 'comm-vault-interment', label: 'Community Vault Interment' },
  { id: 'e-libing', label: 'E-Libing' },
  { id: 'others', label: 'Others' },
];

export const AGENT = {
  title: 'Be a sales agent',
  body: 'Step into a fulfilling role helping families find a peaceful and dignified final resting place for their loved ones. Enjoy competitive commissions, extensive training, and the flexibility to build your own client base — in a meaningful and supportive environment.',
  perks: ['Competitive commissions', 'Extensive training', 'Flexible schedule'],
};

/* Recent posts on @montecieloeternalgardens, newest first: the shortcode from each
   https://www.instagram.com/p/<code>/ link. Shown with Instagram's official embeds in the community
   section; add a new code at the top and drop the oldest to refresh it. */
export const INSTAGRAM_POSTS = ['Dgtgc9aN9fT', 'Dgov-YzH2RG', 'DgY3UrJnytM', 'DgRSKmXnwrB', 'DgRElyXHzU8'];

/* Resolved from the live site's social redirects (/website/social/*) on 2026-12-10.
   Twitter and LinkedIn are not configured there (404), so they are left out. */
export const SOCIALS = [
  {
    id: 'facebook',
    name: 'Facebook',
    handle: 'brdc.montecielo',
    url: 'https://www.facebook.com/brdc.montecielo',
    blurb: 'Promos, events, and announcements from the grounds.',
    cta: 'Follow on Facebook',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    handle: '@montecieloeternalgardens',
    url: 'https://www.instagram.com/montecieloeternalgardens/',
    blurb: 'Quiet moments and views of the garden, season by season.',
    cta: 'Follow on Instagram',
  },
  {
    id: 'messenger',
    name: 'Messenger',
    handle: 'Chat with our sales team',
    url: 'https://m.me/brdc.montecielo',
    blurb: 'Ask about lots, services, or schedules in a private chat.',
    cta: 'Message us',
  },
];
