import { CONTACT_EMAIL, MINIMUM_AGE, type LegalDocument } from './types';

export const privacyPolicy: LegalDocument = {
  title: 'Integritetspolicy',
  updated: '10 december 2026',
  intro: [
    'Den här policyn beskriver hur epaRadar hanterar personuppgifter i mobilappen och på eparadar.se. epaRadar är en app för dig med EPA-traktor: du kan skapa en profil, visa upp din EPA, hitta kompisar, chatta, ordna träffar och dela din plats med kompisar.',
  ],
  sections: [
    {
      heading: 'Vem som ansvarar',
      blocks: [
        `epaRadar drivs av Tom Larsson, en privatperson i Sverige. Han är personuppgiftsansvarig för dina uppgifter. Du når oss på ${CONTACT_EMAIL}.`,
      ],
    },
    {
      heading: 'Vem appen är till för',
      blocks: [
        `Du måste vara minst ${MINIMUM_AGE} år för att använda epaRadar. Vi frågar efter ditt födelsedatum när du skapar konto. Vi kontrollerar det och sparar bara födelseåret. Om du är under gränsen får du inget konto, och vi sparar inget om dig. Om du redan hade loggat in med en bekräftad e-postadress sparar vi en avidentifierad kod av adressen (ett hashvärde, inte själva adressen), så att kontot inte kan användas. På iPhone och Android kan vi också fråga telefonen om du är under gränsen. Telefonen svarar bara med ett åldersintervall, och vi sparar inte svaret. Många som använder appen är minderåriga, så allt som visar var du är är privat från början och delas bara med dina kompisar.`,
        'Av säkerhetsskäl delas användarna in i två åldersgrupper efter födelseår: den yngre gruppen är de som fyller högst 18 år i år, den äldre de som fyller 19 år eller mer. De två grupperna kan inte hitta, lägga till eller skriva till varandra. Vi använder det sparade födelseåret för det.',
      ],
    },
    {
      heading: 'Vilka uppgifter vi behandlar',
      blocks: [
        [
          'Konto: e-postadress, lösenord (krypterat) och födelseår (inte hela födelsedatumet). Födelseåret syns bara för dig.',
          'Profil: visningsnamn, användarnamn, profiltext, profilbild och dina EPA:or med bilder.',
          'Kompisar: vilka du är kompis med, kompisförfrågningar, blockeringar och tillfälliga kompiskoder (QR).',
          'Innehåll: poster med bilder, reaktioner på poster, chattmeddelanden (även poster och träffar du skickar i en chatt), bilder i chatten, reaktioner, gruppchattar och vilka chattar du har tystat.',
          'Karta: din position, riktning och om du rör dig när platsdelning är på, din status, spots du placerar (Häng och Varning) med bilder, om du svarar att en varning finns kvar eller är borta, poster du släpper på kartan, träffar du skapar (namn, tid, plats och beskrivning), intresse och incheckningar.',
          'Radarn: din position i ungefär 20 sekunder medan du själv letar.',
          'Rapporter: när du rapporterar något sparar vi en kopia av innehållet, din anledning och det du skriver till oss. Rapporterna läses av epaRadars admin i appen, som kan ta bort innehåll som bryter mot reglerna. Den du rapporterar får aldrig veta vem som rapporterade.',
          'Problemrapporter: när du rapporterar ett problem i appen sparar vi det du skriver, appversion, telefonmodell, vilken skärm du var på och, om du väljer det, en bild. Efter att du skakat telefonen är bilden en skärmbild av skärmen du var på, och den visar det som fanns på skärmen, till exempel kartan med dina kompisars platser eller meddelanden. Du ser bilden innan du skickar. Rapporten mejlas till oss.',
          'Teknik: en token för aviseringar, vilka sorters aviseringar du har stängt av, när du öppnar appen och felrapporter när appen kraschar. För att stoppa missbruk räknar vi hur många gånger samma IP-adress skapar konto eller skriver upp sig på väntelistan: vi sparar bara ett oåterkalleligt kodat värde av adressen, inte adressen själv.',
        ],
        'Skrev du upp dig på webbplatsens väntelista sparar vi din e-postadress för att mejla dig när appen är ute.',
      ],
    },
    {
      heading: 'Varför vi behandlar uppgifterna',
      blocks: [
        'För att driva ditt konto, visa ditt och dina kompisars innehåll, leverera chatt, karta och träffar, skicka aviseringar, hålla appen säker, hantera rapporter och hitta och rätta fel, både de du rapporterar och de som får appen att krascha. Har du skapat konto på webben innan appen finns att ladda ner mejlar vi dig en gång när den är ute.',
      ],
    },
    {
      heading: 'Rättslig grund',
      blocks: [
        'Det som behövs för att appen ska fungera grundar sig på avtalet med dig (våra användarvillkor). Platsdelning bygger på ditt samtycke, som du kan ta tillbaka när som helst. Åldersgräns, rapporter, problemrapporter och blockering grundar sig på vårt berättigade intresse av att hålla appen trygg. Felrapporter grundar sig på vårt berättigade intresse av att appen fungerar. Mejlet när appen är ute hör till avtalet med dig, eftersom du skapat ett konto för appen, och skickas bara en gång.',
      ],
    },
    {
      heading: 'Din plats',
      blocks: [
        [
          'Platsdelning är av från början och slås bara på om du själv väljer det. När du slår på den väljer du hur länge: 1 timme, 8 timmar eller tills du stänger av. När tiden är ute slutar dina kompisar se dig.',
          'När den är på ser bara dina kompisar var du är, med exakt position. Du kan välja ungefärlig position i Inställningar.',
          'Bakgrundsplats används bara om du har gett telefonen den behörigheten och har platsdelning på. Telefonen visar då en avisering.',
          'Spots och träffar du placerar på kartan syns bara för dina kompisar.',
          'Väljer du att släppa en post på kartan sparas platsen där du var när du postade. Bara dina kompisar ser den, och platsen raderas efter 24 timmar. Posten finns kvar i flödet utan plats. Har du valt ungefärlig position avrundas platsen.',
          'Du stänger av delningen genom att trycka på dig själv på kartan eller i Inställningar.',
        ],
      ],
    },
    {
      heading: 'Hur länge vi sparar',
      blocks: [
        [
          'Din position: raderas efter 12 timmar utan uppdatering.',
          'Status: 1 timme. Varningar: 2 timmar, eller tills fem har svarat att den är borta. Dina svar på en varning raderas med varningen. Häng-spots, bilder på dem och platsen för poster på kartan: 24 timmar.',
          'Träffar raderas ett dygn efter att de började, tillsammans med intresse och incheckningar.',
          'Radarn: 2 minuter.',
          'Räknaren mot missbruk (kodad IP-adress): 10 minuter.',
          'Konto, profil, poster, reaktioner och meddelanden: tills du tar bort dem eller raderar kontot.',
          'Konto där e-postadressen inte bekräftas inom 7 dagar: raderas automatiskt.',
          'Rapporter: så länge vi behöver dem för att hantera ärendet.',
          'Problemrapporter och bilder i dem: 30 dagar.',
          'Väntelistan: tills lanseringsbeskedet har skickats eller du ber oss radera adressen.',
          'Säkerhetskopior av databasen och uppladdade bilder: krypterade, sparas på en egen dator i Sverige och raderas efter 14 dagar. Raderar du kontot eller en bild finns uppgifterna kvar i säkerhetskopiorna i upp till 14 dagar.',
        ],
      ],
    },
    {
      heading: 'Vem som ser vad',
      blocks: [
        'Poster, spots, träffar och din position syns bara för dina kompisar. Nya chattar kan bara startas mellan kompisar. Ditt profilkort (visningsnamn, användarnamn och profilbild) syns för andra inloggade användare så att ni kan hitta varandra. Din profiltext och dina EPA:or syns bara för dig och dina kompisar. Rapporterat innehåll syns också för epaRadars admin, men admin ser inte din plats eller dina spots på kartan om ni inte är kompisar. Ingenting syns för den som inte är inloggad. Vi säljer inte personuppgifter och använder dem inte för reklam.',
      ],
    },
    {
      heading: 'Leverantörer',
      blocks: [
        [
          'Supabase lagrar databas, bilder och inloggning i EU (Irland).',
          'Expo skickar aviseringar vidare till Google (Android) och Apple (iOS). Aviseringar för meddelanden innehåller bara avsändarens namn och, i grupper, gruppens namn, aldrig texten. Du väljer vilka sorters aviseringar du får under Inställningar → Aviseringar. Expo levererar också appens uppdateringar: när appen startar frågar den Expo om det finns en ny version och skickar då appversion, plattform och ett slumpat id för installationen. Expo ser din IP-adress men inte vem du är.',
          'Resend skickar mejlet när appen är ute, mejl när du bekräftar din e-post eller byter lösenord, och rapporter och problemrapporter till oss.',
          'Cloudflare Turnstile kontrollerar att det är en människa och inte ett program som skapar konton. Kontrollen körs i appen och på app.eparadar.se när du skapar konto, loggar in, byter lösenord, ber om ett nytt bekräftelsemejl, och raderar kontot. Cloudflare får då din IP-adress och uppgifter om din enhet och webbläsare eller app, och svarar ja eller nej. Vi sparar inget av det själva.',
          'Google Firebase Crashlytics tar emot en felrapport när appen kraschar: vad som gick fel i koden, telefonmodell, version av operativsystemet och appen, och ett slumpat id för installationen. Rapporten säger inte vem du är, och Google raderar den efter 90 dagar.',
          'Kartbilderna kommer från OpenFreeMap. De ser din IP-adress men inte vem du är.',
          'Webbplatsen och kontosidorna på app.eparadar.se ligger hos Vercel. När appen startar hämtar den en liten fil från webbplatsen som säger vilken version av appen som minst behövs. Vercel ser då din IP-adress men inte vem du är.',
        ],
        'Leverantörerna behandlar uppgifterna åt oss enligt sina villkor och personuppgiftsbiträdesavtal. När uppgifter hanteras utanför EU sker det med EU:s standardavtalsklausuler.',
      ],
    },
    {
      heading: 'Dina rättigheter',
      blocks: [
        [
          'Ladda ner dina uppgifter i appen eller på app.eparadar.se under Inställningar → Ladda ner mina uppgifter.',
          'Rätta uppgifter direkt i appen, eller be oss göra det.',
          'Radera ditt konto i appen eller på app.eparadar.se under Inställningar → Radera konto. Hur det går till står på eparadar.se/radera-konto.',
          'Ta tillbaka ditt samtycke till platsdelning när som helst.',
          'Klaga hos Integritetsskyddsmyndigheten (IMY) om du tycker att vi gör fel.',
        ],
        `Hör av dig till ${CONTACT_EMAIL} om du har frågor.`,
      ],
    },
    {
      heading: 'Webbplatsen',
      blocks: [
        'eparadar.se och app.eparadar.se använder inga cookies och ingen spårning för reklam. När du loggar in på app.eparadar.se sparas inloggningen och några inställningar i webbläsarens lokala lagring tills du loggar ut.',
      ],
    },
    {
      heading: 'Ändringar',
      blocks: [
        'Om vi ändrar policyn uppdaterar vi datumet högst upp och berättar om större ändringar i appen.',
      ],
    },
  ],
};
