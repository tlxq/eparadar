import { CONTACT_EMAIL, MINIMUM_AGE, type LegalDocument } from './types';

export const safety: LegalDocument = {
  title: 'Säkerhet',
  updated: '20 december 2026',
  intro: [
    'epaRadar har nolltolerans mot sexuellt utnyttjande och sexuella övergrepp mot barn (på engelska child sexual abuse and exploitation, CSAE). Många som använder appen är mellan 15 och 17 år. Här står vad som är förbjudet, hur du rapporterar och vad som händer sedan.',
  ],
  sections: [
    {
      heading: 'Det här är förbjudet',
      blocks: [
        [
          'Bilder, filmer eller texter som visar sexuella övergrepp mot barn (CSAM).',
          'Att kontakta någon under 18 för att få sexuella kontakter, bilder eller träffar (grooming).',
          'Att be om, tjata om eller sprida nakenbilder av någon under 18, även om personen själv skickat dem.',
          'Att hota med att sprida bilder för att få något (sextortion).',
          'Att använda epaRadar för att hitta, träffa eller följa efter någon under 18 i sexuellt syfte.',
          'Annat innehåll som sexualiserar barn.',
        ],
      ],
    },
    {
      heading: 'Åldersgrupper',
      blocks: [
        'Av säkerhetsskäl delas användarna in i två åldersgrupper efter födelseår: den yngre gruppen är de som fyller högst 18 år i år, den äldre de som fyller 19 år eller mer. De två grupperna kan inte hitta, lägga till eller skriva till varandra.',
      ],
    },
    {
      heading: 'Så rapporterar du',
      blocks: [
        'Tryck på de tre prickarna eller håll in på innehållet och välj Rapportera, eller öppna personen och välj Rapportera eller Blockera. Den du blockerar kan inte se dig, din plats eller skriva till dig, och får inget besked om det.',
        `Du kan också mejla ${CONTACT_EMAIL}. Skriv vad det gäller och vem, men skicka inte själva bilderna.`,
        'Är någon i fara, ring 112. Du kan anmäla brott till Polisen på 114 14 eller polisen.se. Behöver du prata med någon kan du ringa BRIS på 116 111.',
      ],
    },
    {
      heading: 'Vad som händer sedan',
      blocks: [
        [
          'Rapporter som rör barn går före alla andra.',
          'Innehållet tas bort och kontot stängs av.',
          'Vi anmäler till Polisen och lämnar de uppgifter som Polisen behöver för att utreda.',
        ],
      ],
    },
    {
      heading: 'Så skyddar appen unga',
      blocks: [
        [
          `Du måste vara minst ${MINIMUM_AGE} år, och vi frågar efter födelsedatum när du skapar konto.`,
          'Din plats är av från början och syns bara för dina polare, aldrig för alla.',
          'Bara polare kan skriva till dig.',
          'Du kan blockera och rapportera på varje skärm med innehåll från andra.',
        ],
      ],
    },
    {
      heading: 'Kontakt',
      blocks: [
        `Frågor om barnsäkerhet på epaRadar går till ${CONTACT_EMAIL}. Vi följer svensk lag och EU:s regler om sexuella övergrepp mot barn.`,
      ],
    },
  ],
};
