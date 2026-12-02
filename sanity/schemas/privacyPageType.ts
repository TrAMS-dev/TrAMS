import { defineField, defineType } from 'sanity'
import { heroField } from './heroField'
import { PRIVACY_DEFAULT_CONTENT } from '../../lib/privacyDefaults'

/**
 * Personvernerklæringen på /personvern. Opprettes med et utkast (lib/privacyDefaults.ts)
 * som styret fyller ut og publiserer.
 */
export const privacyPageType = defineType({
    name: 'privacyPage',
    title: 'Personvernerklæring',
    type: 'document',
    initialValue: () => ({
        content: PRIVACY_DEFAULT_CONTENT,
    }),
    fields: [
        heroField('personvern'),
        defineField({
            name: 'content',
            title: 'Innhold',
            description:
                'Fyll inn alt som står i [STYRET: …] før du publiserer. Teksten må stemme med det nettsiden faktisk gjør: hvilke opplysninger skjemaene samler inn, og hvilke tjenester som brukes.',
            type: 'array',
            of: [{ type: 'block' }],
            validation: (rule) => [
                rule.required(),
                rule.custom((blocks) => {
                    const text = JSON.stringify(blocks ?? [])
                    return text.includes('[STYRET:')
                        ? 'Teksten inneholder fortsatt [STYRET: …]. Fyll inn eller fjern disse før du publiserer.'
                        : true
                }),
            ],
        }),
        defineField({
            name: 'lastUpdated',
            title: 'Sist oppdatert',
            description: 'Datoen som vises øverst på siden. Oppdater den når innholdet endres.',
            type: 'date',
            validation: (rule) => rule.required(),
        }),
    ],
    preview: {
        prepare() {
            return { title: 'Personvernerklæring' }
        },
    },
})
