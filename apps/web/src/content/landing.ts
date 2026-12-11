import { SITE } from '../config/site';

export type Lang = 'sv' | 'en';

export const LANDING = {
  sv: {
    title: 'epaRadar – Se var polarna är',
    description:
      'Livekarta och häng för dig som kör EPA eller A-traktor. Du styr själv vem som ser var du är. Släpps snart till iPhone och Android.',
    ogImageAlt: 'epaRadar – livekarta för EPA och A-traktor',
    other: { label: 'EN', aria: 'Switch to English', href: SITE.routes.homeEn },
    legalNav: 'Juridik',
    cta: 'Skapa konto',
    skip: 'Hoppa till innehållet',
    navLabel: 'Meny',
    navHow: 'Funktioner',
    navSafety: 'Integritet',
    kicker: 'För EPA och A-traktor',
    h1: ['Var är alla ikväll?', 'Kolla radarn.'],
    lead: 'Se var polarna är ute, eller sätt ut nästa häng.',
    note: 'Du syns inte förrän du slår på det.',
    meetup: 'Macken · 5 kommer',
    mapAlt: 'Kartan i appen med polare som delar sin plats',
    sections: {
      friends: {
        eyebrow: '01 · Livekarta',
        h: ['Det är drag ikväll.', 'Se vilka som är ute.'],
        p: 'Bara polare du har accepterat ser var du är. Inga främlingar.',
        alt: 'Dina polare och en förfrågan att acceptera eller neka',
      },
      meetups: {
        eyebrow: '02 · Häng',
        h: ['Sätt ut ett häng.', 'Samla polarna.'],
        p: 'Välj en plats på kartan. Hänget försvinner av sig själv efter 24 timmar.',
        alt: 'Ett häng med polare som kommer',
      },
      feed: {
        eyebrow: '03 · Flödet',
        h: ['Nytt projekt? Nya fälgar?', 'Dela det.'],
        p: 'Lägg upp bilder och snacka i chatten. Bara ni ser det.',
        alt: 'Flödet med bilder från polarna',
      },
    },
    band: { alt: 'En vit Volvo 240 på en grusväg genom skogen', credit: 'Foto: Niko Saparilas' },
    safety: {
      h: ['Full kontroll.', 'Inga konstigheter.'],
      items: [
        ['Av från start', 'Du delar aldrig din plats utan att slå på det själv.'],
        ['Bara dina polare', 'Ingen annan än dina polare ser var du är.'],
        ['Raderas av sig själv', 'Har din plats inte uppdaterats på 12 timmar raderas den.'],
        ['Blockera och anmäl', 'Direkt i appen, på alla profiler, inlägg och chattar.'],
      ],
      more: 'Läs mer om hur vi skyddar dig',
    },
    end: {
      h: ['Släpps snart.', 'iPhone och Android.'],
      p: 'Skapa ett konto nu så mejlar vi när appen är ute.',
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
    navLabel: 'Menu',
    navHow: 'Features',
    navSafety: 'Privacy',
    kicker: 'Built for EPA and A-traktor',
    h1: ['Where’s everyone tonight?', 'Check the radar.'],
    lead: 'See where your friends are out, or drop the next hangout.',
    note: 'You don’t show up until you turn it on.',
    meetup: 'Gas station · 5 going',
    mapAlt: 'The map in the app with friends sharing their location',
    sections: {
      friends: {
        eyebrow: '01 · Live map',
        h: ['It’s on tonight.', 'See who’s out.'],
        p: 'Only friends you’ve accepted see where you are. Zero randoms.',
        alt: 'The friends list with a request to accept or decline',
      },
      meetups: {
        eyebrow: '02 · Hangouts',
        h: ['Drop a hangout.', 'Get everyone there.'],
        p: 'Pick a place on the map. The hangout disappears by itself after 24 hours.',
        alt: 'A hangout with friends who are coming',
      },
      feed: {
        eyebrow: '03 · The feed',
        h: ['New project? Fresh rims?', 'Share it.'],
        p: 'Share photos and chat. Only your friends see it.',
        alt: 'The feed with photos from friends',
      },
    },
    band: {
      alt: 'A white Volvo 240 on a gravel road through a forest',
      credit: 'Photo: Niko Saparilas',
    },
    safety: {
      h: ['Total control.', 'No weird stuff.'],
      items: [
        ['Off by default', 'You never share your location unless you turn it on.'],
        ['Your friends only', 'Nobody outside your friends list sees where you are.'],
        ['Auto-delete', 'If your location hasn’t updated in 12 hours, it’s deleted.'],
        ['Block and report', 'Right in the app, on every profile, post and chat.'],
      ],
      more: 'Read more about how we protect you (in Swedish)',
    },
    end: {
      h: ['Dropping soon.', 'iPhone and Android.'],
      p: 'Create an account now and we’ll email you when the app is out.',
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
