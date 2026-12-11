import { SITE } from '../config/site';

export type Lang = 'sv' | 'en';

export const LANDING = {
  sv: {
    title: 'epaRadar – Se var polarna är',
    description:
      'Livekarta och häng för dig som kör EPA eller A-traktor. Du bestämmer själv vem som ser var du är. Släpps snart till iPhone och Android.',
    ogImageAlt: 'epaRadar – livekarta för EPA och A-traktor',
    other: { label: 'EN', aria: 'Switch to English', href: SITE.routes.homeEn },
    legalNav: 'Juridik',
    cta: 'Skapa konto',
    skip: 'Hoppa till innehållet',
    homeAria: 'epaRadar, till början',
    explore: 'Utforska',
    navLabel: 'På sidan',
    nav: ['Karta', 'Häng', 'Flödet', 'Säkerhet'],
    kicker: 'För EPA och A-traktor',
    h1: ['Var är alla i kväll?', 'Kolla radarn.'],
    lead: 'Se var det är drag i kväll. Sätt ut nästa häng.',
    note: 'Du syns inte förrän du slår på det.',
    alts: {
      hero: 'En gammal kombi på en grusväg en natt, varningstriangeln lyser',
      rastplats: 'Tre bilar på en rastplats bland björkar en natt',
      mack: 'En mack på landet en natt, varmt ljus under taket',
      hero2: 'En bil vid vägkanten en natt',
      mobil: 'Kartan i epaRadar på skärmen i en bil en natt',
    },
    sections: {
      map: {
        h: 'Se vilka som är ute.',
        p: 'Polarna syns på kartan när de delar. Du delar bara om du slår på det.',
        alt: 'Dina polare och en förfrågan att acceptera eller neka',
      },
      hang: {
        h: 'Samla polarna.',
        p: 'Välj plats och tid. Polarna ser det direkt och säger om de kommer.',
        alt: 'Ett häng med polare som kommer',
      },
      feed: {
        h: ['Stylat bilen?', 'Dela den.'],
        p: 'Bilder och chatt, bara för polarna.',
        alt: 'Flödet med bilder från polarna',
      },
    },
    safety: {
      h: 'Du bestämmer.',
      items: [
        ['Vem ser var jag är?', 'Bara dina polare, och bara när du delar.'],
        ['Inte synas?', 'Slå på Gömd, så ser ingen var du är.'],
        ['Av från start.', 'Du delar inget förrän du slår på det.'],
        ['Blockera och anmäl.', 'Direkt i appen, på profiler, inlägg och chattar.'],
      ],
      more: 'Läs mer om hur vi skyddar dig',
    },
    end: {
      h: 'Var först på kartan.',
      p: 'Skapa konto, så mejlar vi dig när appen släpps för iPhone och Android.',
    },
    madeIn: 'Byggd i Sverige.',
    legal: ['Integritetspolicy', 'Användarvillkor', 'Communityregler', 'Säkerhet', 'Radera konto'],
  },
  en: {
    title: 'epaRadar – See where your crew is',
    description:
      'Live map and hangouts for EPA and A-traktor drivers. You decide who sees where you are. Dropping soon on iPhone and Android.',
    ogImageAlt: 'epaRadar – live map for EPA and A-traktor drivers',
    other: { label: 'SV', aria: 'Byt till svenska', href: SITE.routes.home },
    legalNav: 'Legal',
    cta: 'Create account',
    skip: 'Skip to content',
    homeAria: 'epaRadar, back to the top',
    explore: 'Explore',
    navLabel: 'On this page',
    nav: ['Map', 'Hangouts', 'Feed', 'Safety'],
    kicker: 'Built for EPA and A-traktor',
    h1: ['Where’s everyone tonight?', 'Check the radar.'],
    lead: 'See where it’s happening tonight. Drop the next hangout.',
    note: 'You don’t show up until you turn it on.',
    alts: {
      hero: 'An old estate car on a gravel road at night, its warning triangle lit',
      rastplats: 'Three cars at a rest stop among birches at night',
      mack: 'A country gas station at night, warm light under the roof',
      hero2: 'A car at the roadside at night',
      mobil: 'The epaRadar map on a phone in a car at night',
    },
    sections: {
      map: {
        h: 'See who’s out.',
        p: 'Your friends show up on the map when they share. You only share if you turn it on.',
        alt: 'The friends list with a request to accept or decline',
      },
      hang: {
        h: 'Get everyone there.',
        p: 'Pick a place and a time. Your friends see it right away and say if they’re coming.',
        alt: 'A hangout with friends who are coming',
      },
      feed: {
        h: ['Styled your car?', 'Share it.'],
        p: 'Photos and chat, for your friends only.',
        alt: 'The feed with photos from friends',
      },
    },
    safety: {
      h: 'You decide.',
      items: [
        ['Who sees where I am?', 'Only your friends, and only when you share.'],
        ['Want to stay unseen?', 'Turn on Hidden and nobody sees where you are.'],
        ['Off by default.', 'You share nothing until you turn it on.'],
        ['Block and report.', 'Right in the app, on profiles, posts and chats.'],
      ],
      more: 'Read more about how we protect you (in Swedish)',
    },
    end: {
      h: 'Be first on the map.',
      p: 'Create an account and we’ll email you when the app drops for iPhone and Android.',
    },
    madeIn: 'Built in Sweden.',
    legal: [
      'Privacy policy (in Swedish)',
      'Terms of use (in Swedish)',
      'Community rules (in Swedish)',
      'Safety (in Swedish)',
      'Delete account (in Swedish)',
    ],
  },
} as const;
