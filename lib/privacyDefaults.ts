/**
 * Utkast til personvernerklæring. Brukes som startverdi i Sanity Studio når
 * dokumentet «Personvernerklæring» opprettes. Styret går gjennom teksten, fyller inn
 * alt som står i [STYRET: …] og publiserer. Før det er publisert viser /personvern
 * bare en kort reservetekst (se app/(general)/personvern/page.tsx), så utkastet
 * aldri går ut uten at noen har sett på det.
 *
 * Teksten beskriver det nettsiden faktisk gjør per desember 2026. Endrer dere hva
 * som samles inn eller hvilke tjenester som brukes, må erklæringen oppdateres.
 *
 * Kun relative importer: filen brukes også av Sanity-skjemaet.
 */

type Span = { _type: 'span'; _key: string; text: string; marks: string[] }
type Block = {
    _type: 'block'
    _key: string
    style: 'normal' | 'h2'
    listItem?: 'bullet'
    level?: number
    markDefs: { _key: string; _type: 'link'; href: string }[]
    children: Span[]
}

type Part = string | { text: string; href: string }

let keyCounter = 0
const key = () => `p${(keyCounter++).toString(36).padStart(5, '0')}`

function block(style: Block['style'], parts: Part[], listItem?: 'bullet'): Block {
    const markDefs: Block['markDefs'] = []
    const children: Span[] = parts.map((part) => {
        if (typeof part === 'string') return { _type: 'span', _key: key(), text: part, marks: [] }
        const linkKey = key()
        markDefs.push({ _key: linkKey, _type: 'link', href: part.href })
        return { _type: 'span', _key: key(), text: part.text, marks: [linkKey] }
    })
    return {
        _type: 'block',
        _key: key(),
        style,
        markDefs,
        children,
        ...(listItem ? { listItem, level: 1 } : {}),
    }
}

const h2 = (text: string) => block('h2', [text])
const p = (...parts: Part[]) => block('normal', parts)
const li = (...parts: Part[]) => block('normal', parts, 'bullet')

const mail = { text: 'web@trams.no', href: 'mailto:web@trams.no' }

export const PRIVACY_DEFAULT_CONTENT: Block[] = [
    p(
        'Trondheim Akuttmedisinske Studentforening (TrAMS), org.nr. 994 089 358, er behandlingsansvarlig for personopplysningene vi samler inn på trams.no. Styret har det overordnede ansvaret. Spørsmål om personvern sender du til ',
        mail,
        '.'
    ),

    h2('Påmelding til arrangementer'),
    p('Når du melder deg på et arrangement, lagrer vi:'),
    li('navn, e-postadresse og kull'),
    li('telefonnummer, hvis arrangementet ber om det'),
    li('allergier og matpreferanser, hvis du fyller det inn (valgfritt)'),
    li('svar på spørsmål arrangøren har lagt til i påmeldingen'),
    li('om du har bekreftet at du er medlem, om du har plass eller står på venteliste, og om du møtte opp'),
    li('eventuelle interne kommentarer arrangørene skriver om påmeldingen'),
    p(
        'Vi bruker opplysningene til å gjennomføre arrangementet: holde orden på plasser og venteliste, sende bekreftelse, påminnelse og tilbakemeldingsskjema, og lage kursbevis når arrangementet gir det. Grunnlaget er at du har meldt deg på (personvernforordningen art. 6 nr. 1 bokstav b). [STYRET: bekreft behandlingsgrunnlaget]'
    ),
    p(
        'Allergier kan være helseopplysninger. Dem lagrer vi bare hvis du selv skriver dem inn, og bare for å bestille mat (art. 9 nr. 2 bokstav a, samtykke). Du kan be oss slette dem når som helst.'
    ),
    p(
        'Navnet og kullet ditt vises i den offentlige deltakerlisten på arrangementssiden. E-post, telefon, allergier og svar ser bare godkjente arrangører i TrAMS.'
    ),
    p(
        'Tilbakemeldingsskjemaet etter et arrangement er anonymt: svarene lagres uten kobling til påmeldingen din.'
    ),

    h2('Bestilling av førstehjelpskurs'),
    p(
        'Når en bedrift eller organisasjon bestiller kurs, lagrer vi navn, telefonnummer og e-postadresse til kontaktpersonen, organisasjonsnummer og opplysningene om kurset. Vi bruker dem til å planlegge, gjennomføre og fakturere kurset (art. 6 nr. 1 bokstav b). Bestillingen lagres i databasen vår og i et regneark i Google Workspace som de kursansvarlige bruker.'
    ),

    h2('Kontoer for administratorer'),
    p(
        'Styremedlemmer og arrangører som logger inn på nettsiden har en konto med navn og trams.no-adresse. Innloggingen bruker en informasjonskapsel som er nødvendig for at den skal virke.'
    ),

    h2('Hvem som behandler opplysningene for oss'),
    p('Vi selger aldri personopplysninger. Disse leverandørene lagrer eller behandler dem på våre vegne:'),
    li('Vercel (drift av nettsiden og anonym besøksstatistikk), USA'),
    li('Supabase (database og innlogging), [STYRET: region, f.eks. EU (Frankfurt)]'),
    li('Resend (utsending av e-post), USA'),
    li('Google (regneark for kursbestillinger), [STYRET: region]'),
    li('Sanity (innholdet på nettsiden; ingen opplysninger fra skjemaene)'),
    p(
        'Når opplysninger overføres til USA, skjer det etter EUs rammeverk for personvern mellom EU og USA (Data Privacy Framework) eller EUs standard personvernbestemmelser. [STYRET: bekreft at det finnes databehandleravtale med hver leverandør]'
    ),

    h2('Hvor lenge vi lagrer opplysningene'),
    li('Påmeldinger: [STYRET: f.eks. slettes eller anonymiseres 12 måneder etter arrangementet. Navn og oppmøte kan beholdes lenger hvis kursbeviset skal kunne hentes ut.]'),
    li('Kursbestillinger: [STYRET: f.eks. 5 år, fordi bokføringsloven krever at fakturagrunnlag oppbevares så lenge]'),
    li('Administratorkontoer: til kontoen slettes, f.eks. når vervet ditt er over.'),

    h2('Informasjonskapsler og statistikk'),
    p(
        'Vi bruker ikke informasjonskapsler for sporing eller markedsføring. Besøksstatistikken (Vercel Web Analytics og Speed Insights) bruker ingen informasjonskapsler og kan ikke knyttes til deg. Videoer fra YouTube lastes først når du trykker «Spill av», og da kan YouTube (Google) lagre informasjonskapsler.'
    ),

    h2('Rettighetene dine'),
    p(
        'Du har rett til å få vite hvilke opplysninger vi har om deg, få dem rettet eller slettet, begrense eller protestere mot behandlingen, få dem utlevert i et maskinlesbart format, og trekke tilbake et samtykke. Send en e-post til ',
        mail,
        ', så svarer vi innen 30 dager.'
    ),
    p(
        'Mener du at vi behandler opplysningene dine i strid med regelverket, kan du klage til ',
        { text: 'Datatilsynet', href: 'https://www.datatilsynet.no' },
        '.'
    ),
]
