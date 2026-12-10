# Google Play — deklaration av bakgrundsplats

Det här underlaget beskriver epaRadars användning av `ACCESS_BACKGROUND_LOCATION` inför
Play Console-deklarationen. Formuleringen ska stämmas av mot Googles aktuella formulär innan
publicering.

## Vilken kärnfunktion kräver bakgrundsplats?

Frivillig platsdelning med kompisar på livekartan. Användaren kan låta sina kompisar
se var användaren befinner sig även när epaRadar inte visas på skärmen. Funktionen används för
att hitta varandra vid körning och på träffar, vilket är en central del av appen.

## Varför räcker inte plats när appen används?

När appen ligger i bakgrunden skulle enbart platsåtkomst medan appen används sluta uppdatera
kompisens position. Då skulle livekartan visa en gammal eller missvisande plats just när
användaren kör till eller är på en träff. Bakgrundsplats behövs för att uppdatera den
frivilligt delade positionen under dessa tillfällen.

## Hur aktiveras funktionen?

Platsdelning är avstängd som standard. Användaren slår själv på `Dela min plats` i
Inställningar. Appen förklarar först vad delningen innebär ("Dela din plats?") och ber sedan
om platsåtkomst medan appen används. I introduktionen står samma förklaring på skärmen "Synas på kartan?", och knappen "Dela med kompisar" ber direkt om platsåtkomst. Direkt efter det förklarar appen bakgrundsdelningen
("Dela även när appen är stängd?", med knappen "Inte nu") innan Android ber om "Tillåt
alltid". Har användaren sagt nej visar Inställningar raden "Dela även när appen är stängd",
som visar samma förklaring innan Android frågar. Säger användaren nej delas platsen bara medan appen är öppen. Appen visar en foreground-service-notis medan bakgrundsdelningen är aktiv.
Användaren kan slå på spökläge, stänga av delningen i Inställningar eller återkalla behörigheten i Androids
inställningar.

## Vem kan se platsen?

Endast användarens kompisar (accepterade kompisförfrågningar) enligt appens åtkomstregler. Platsen är inte offentlig,
visas inte för utloggade besökare och delas inte med andra användare som inte är kompisar.

## Hur används platsen?

Platsen används för:

- kompisarnas liveposition på kartan när platsdelning är aktiverad,
- kartans egen position,
- incheckning på en träff när användaren är inom 150 meter från den.

Platsen säljs inte och används inte för annonsering eller profilering.

## Tydlig information i appen

Inställningsskärmen säger att kompisar kan se användarens position på kartan, att ingen annan kan
se den och att delningen kan stängas av när som helst. Android-konfigurationen beskriver också
att epaRadar visar användarens plats för kompisar på kartan när bakgrundsdelning är aktiverad.

## Säkerhet och minderåriga

epaRadar riktar sig till ungdomar i EPA-traktorålder. Platsdelning kräver ett aktivt val,
syns bara för kompisar och är aldrig offentlig. Detta är en communityfunktion, inte en
övervakningsfunktion; användaren kan när som helst stänga av den.
