import { CONTACT_EMAIL, MINIMUM_AGE, type LegalDocument } from './types';

export const privacyPolicy: LegalDocument = {
  title: 'Integritetspolicy',
  updated: '25 december 2026',
  intro: [
    'Den här policyn beskriver hur epaRadar hanterar personuppgifter i mobilappen och på eparadar.se. epaRadar är en app för dig med EPA-traktor: du kan skapa en profil, visa upp din EPA, hitta polare, chatta, ordna häng och dela din plats med polare.',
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
        `Du måste vara minst ${MINIMUM_AGE} år för att använda epaRadar. Vi frågar efter ditt födelsedatum när du skapar konto. Vi kontrollerar det och sparar bara födelseåret. Om du är under gränsen får du inget konto, och vi sparar inget om dig. Appen minns bara på din telefon att du blev nekad, så att samma fråga inte ställs igen. Det tas bort när du tar bort appen och skickas inte till oss. Om du redan hade loggat in med en bekräftad e-postadress sparar vi en avidentifierad kod av adressen (ett hashvärde, inte själva adressen), så att kontot inte kan användas. På iPhone och Android kan vi också fråga telefonen om du är under gränsen. Telefonen svarar bara med ett åldersintervall, och vi sparar inte svaret. Många som använder appen är minderåriga, så allt som visar var du är är privat från början och delas bara med dina polare.`,
        'Av säkerhetsskäl delas användarna in i två åldersgrupper efter födelseår: den yngre gruppen är de som fyller högst 18 år i år, den äldre de som fyller 19 år eller mer. De två grupperna kan inte hitta, lägga till eller skriva till varandra. Vi använder det sparade födelseåret för det.',
      ],
    },
    {
      heading: 'Vilka uppgifter vi behandlar',
      blocks: [
        [
          'Konto: e-postadress, lösenord (krypterat) och födelseår (inte hela födelsedatumet). Födelseåret syns bara för dig.',
          'Profil: visningsnamn, användarnamn, profiltext, profilbild och dina EPA:or med bilder.',
          'Polare: vilka du är polare med, förfrågningar om att bli polare och blockeringar. Din QR-kod och din länk visar bara ditt användarnamn.',
          'Innehåll: inlägg med bilder, reaktioner och kommentarer på inlägg, chattmeddelanden (även inlägg och häng du skickar i en chatt), bilder i chatten, reaktioner, gruppchattar och vilka chattar du har tystat.',
          'Karta: din plats, riktning och om du rör dig när platsdelning är på, din status, pins du sätter ut (Ställe och Varning) med bilder, om du svarar att en varning finns kvar eller är borta, inlägg du sätter ut på kartan, häng du skapar (namn, tid, plats och beskrivning), intresse, incheckningar och inbjudningar till häng (vem som bjöd in vem och om du svarade att du vill med eller inte kan).',
          'Sök: när du söker på ett användarnamn räknar vi hur många gånger du har sökt, som ett kodat värde av ditt konto, för att bromsa den som provar många namn. Hittar du någon sparar vi vem du hittade i 24 timmar, så att du kan öppna profilen och skicka en förfrågan. Sökningar som inte hittar någon sparas inte.',
          'Rapporter: när du rapporterar något sparar vi en kopia av innehållet, din anledning och det du skriver till oss. Rapporterna läses av epaRadars admin i appen, som kan ta bort innehåll som bryter mot reglerna. Den du rapporterar får aldrig veta vem som rapporterade.',
          'Problemrapporter: när du rapporterar ett problem i appen sparar vi det du skriver, appversion, telefonmodell, vilken skärm du var på och, om du väljer det, en bild. Efter att du skakat telefonen är bilden en skärmbild av skärmen du var på, och den visar det som fanns på skärmen, till exempel kartan med dina polares platser eller meddelanden. Du ser bilden innan du skickar. Rapporten mejlas till oss.',
          'Aviseringslista: listan i appen över det som har hänt med dig. För varje rad sparar vi vem som gjorde vad och när: någon vill bli polare med dig, tackade ja till din förfrågan, kommenterade eller reagerade på ditt inlägg, vill med på ditt häng eller bjöd in dig till ett häng. Vi sparar också när du senast öppnade listan. Ingen plats ingår. Bara du ser listan. Ångrar någon sig försvinner raden ur listan. Alla rader tas bort efter 30 dagar, och när du tar bort ditt konto.',
          'Kopia på telefonen: för att appen ska öppna snabbt sparar den på telefonen en kopia av de senaste inläggen i flödet, chattlistan (namn och tider, inte texterna), dina polare och din egen profil. Kopian innehåller aldrig plats, status, pins, häng eller meddelanden. På app.eparadar.se sparas ingen kopia.',
          'Teknik: en token för aviseringar, vilka sorters aviseringar du har stängt av, när du öppnar appen och felrapporter när appen kraschar. För att stoppa missbruk räknar vi hur många gånger samma IP-adress skapar konto: vi sparar bara ett oåterkalleligt kodat värde av adressen, inte adressen själv.',
        ],
      ],
    },
    {
      heading: 'Varför vi behandlar uppgifterna',
      blocks: [
        'För att driva ditt konto, visa ditt och dina polares innehåll, leverera chatt, karta och häng, skicka aviseringar, hålla appen säker, hantera rapporter och hitta och rätta fel, både de du rapporterar och de som får appen att krascha. Har du skapat konto på webben innan appen finns att ladda ner mejlar vi dig en gång när den är ute.',
      ],
    },
    {
      heading: 'Rättslig grund',
      blocks: [
        'Det som behövs för att appen ska fungera grundar sig på avtalet med dig (våra användarvillkor). Platsdelning bygger på ditt samtycke, som du kan ta tillbaka. Åldersgräns, rapporter, problemrapporter och blockering grundar sig på vårt berättigade intresse av att hålla appen trygg. Felrapporter grundar sig på vårt berättigade intresse av att appen fungerar. Mejlet när appen är ute hör till avtalet med dig, eftersom du skapat ett konto för appen, och skickas bara en gång.',
      ],
    },
    {
      heading: 'Din plats',
      blocks: [
        [
          'Du är gömd från början och syns bara om du själv väljer det. Du väljer Synlig eller Gömd på ett ställe: tryck på dig själv eller på spöket på kartan. Du kan vara gömd i 3 timmar, 24 timmar eller tills du visar dig igen. Medan du är gömd ser dina polare inte var du är.',
          'När du är synlig ser bara dina polare var du är, med exakt plats. Är appen eller fliken stängd ser de den senaste platsen och när den uppdaterades, i högst 8 timmar och aldrig efter klockan 05:00.',
          'Appen skickar din plats bara medan den är öppen och syns på skärmen. Stänger du appen eller lägger den i bakgrunden slutar den skicka. Appen använder aldrig bakgrundsplats.',
          'På app.eparadar.se gäller samma sak: webbläsaren delar din plats bara medan fliken är öppen och syns.',
          'Pins och häng du sätter ut på kartan syns bara för dina polare.',
          'När du trycker på Visa vägen lämnas platsen över till Google Maps, eller till Kartor på iPhone. Där gäller deras egna villkor.',
          'En inbjudan till ett häng ser bara den som bjöds in. Den som skapade hänget ser vilka som vill med, men aldrig vilka som svarade att de inte kan.',
          'Väljer du att sätta ut ett inlägg på kartan sparas platsen där du var när du delade det. Bara dina polare ser det, och platsen raderas klockan 05:00. Inlägget finns kvar i flödet utan plats.',
        ],
      ],
    },
    {
      heading: 'Hur länge vi sparar',
      blocks: [
        [
          'Din plats: raderas efter 8 timmar utan uppdatering, och alltid klockan 05:00.',
          'Status, ställen, bilder på dem, platsen för inlägg på kartan och kvällens sken (var minst två polare har varit, utan namn): raderas klockan 05:00 natten efter. Varningar: 2 timmar, eller tills fem har svarat att den är borta. Dina svar på en varning raderas med varningen.',
          'Häng raderas ett dygn efter att de började, tillsammans med intresse, incheckningar och inbjudningar.',
          'Räknaren mot missbruk (kodad IP-adress eller kodat konto): 10 minuter.',
          'Vem du hittade med ett användarnamn eller en länk: 24 timmar.',
          'Kopian på telefonen: innehåll som är äldre än 24 timmar visas aldrig och raderas nästa gång du öppnar appen. Kopian raderas när du loggar ut, byter konto eller raderar kontot.',
          'Konto, profil, inlägg, reaktioner, kommentarer och meddelanden: tills du tar bort dem eller raderar kontot.',
          'Konto där e-postadressen inte bekräftas inom 7 dagar: raderas automatiskt.',
          'Testkonton vid en visning skapas utan e-post och raderas samma dag.',
          'Rapporter: så länge vi behöver dem för att hantera ärendet.',
          'Problemrapporter och bilder i dem: 30 dagar.',
          'Bilder du har sett sparas på telefonen så att de visas snabbare. De tas bort när du loggar ut eller blockerar någon. Bilder på ställen sparas inte på telefonen, bara i minnet medan appen är öppen.',
          'Säkerhetskopior av databasen och uppladdade bilder: krypterade, sparas på en egen dator i Sverige och raderas efter 14 dagar. Raderar du kontot eller en bild finns uppgifterna kvar i säkerhetskopiorna i upp till 14 dagar.',
        ],
      ],
    },
    {
      heading: 'Vem som ser vad',
      blocks: [
        'Inlägg, pins, häng och din plats syns bara för dina polare. Nya chattar kan bara startas mellan polare. Ditt profilkort (visningsnamn, användarnamn och profilbild) syns för dina polare, dem du chattar med och dem som har skickat en förfrågan till dig eller fått en från dig. Den som skriver ditt exakta användarnamn eller öppnar din länk ser kortet i 24 timmar, men bara om ni är i samma åldersgrupp. Polare till dina polare i din åldersgrupp kan få ditt kort föreslaget under Polare, med hur många gemensamma polare ni har, och ser det i 24 timmar. De ser inte din profiltext eller dina EPA:or förrän ni är polare. Du föreslås inte för någon som har blockerat dig eller som du har blockerat, eller för någon du redan är polare med eller har en förfrågan till eller från. Stänger du av Föreslå mig för andra under Integritet föreslås du inte för någon. Döljer du ett förslag föreslås den personen inte för dig igen; vilka du har dolt syns bara för dig och kommer med när du laddar ner dina uppgifter. Kommenterar eller reagerar du på en polares inlägg, eller lägger du en bild på en polares ställe ser polarens andra polare i din åldersgrupp ditt kort bredvid. Ingen blir din polare förrän du har sagt ja. Din profiltext och dina EPA:or syns bara för dig och dina polare. Rapporterat innehåll syns också för epaRadars admin, men admin ser inte din plats eller dina pins på kartan om ni inte är polare. Admin ser också de nyaste medlemmarnas namn, användarnamn och när de gick med, för att hålla koll på nya konton. Ingenting syns för den som inte är inloggad. Vi säljer inte personuppgifter och använder dem inte för reklam.',
      ],
    },
    {
      heading: 'Leverantörer',
      blocks: [
        [
          'Supabase lagrar databas, bilder och inloggning i EU (Irland).',
          'Expo skickar aviseringar vidare till Google (Android) och Apple (iOS). Aviseringar för meddelanden innehåller bara avsändarens namn och, i grupper, gruppens namn, aldrig texten. Du väljer vilka sorters aviseringar du får under Inställningar → Aviseringar. Expo levererar också appens uppdateringar: när appen startar frågar den Expo om det finns en ny version och skickar då appversion, plattform och ett slumpat id för installationen. Expo ser din IP-adress men inte vem du är.',
          'Resend skickar mejlet när appen är ute, mejl när du bekräftar din e-post eller byter lösenord, och rapporter och problemrapporter till oss.',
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
          'Ta tillbaka ditt samtycke till platsdelning.',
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
