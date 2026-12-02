import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/supabase'
import { sendEventSignupEmail } from '@/lib/eventSignupEmail'
import { NextResponse } from 'next/server'
import { isKullAllowed } from '@/utils/functions/activeYears'
import { hasFreeSpotForKull, parseKullPools } from '@/lib/kullPools'
import { parseSignupQuestions, validateSignupAnswers } from '@/lib/signupQuestions'
import { shouldSendConfirmationEmailNow } from '@/lib/confirmationEmailTiming'

/** Kull of rows that count toward max_attendees (excludes waitlist). */
async function confirmedParticipantKull(
    db: SupabaseClient<Database>,
    eventId: number
) {
    const { data, error } = await db
        .from('EventParticipants')
        .select('kull')
        .eq('eventId', eventId)
        .or('status.eq.confirmed,status.is.null')
    return { kull: data?.map((r) => r.kull) ?? null, error }
}

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { name, email, kull, phone, allergies, eventId, confirmedTramsMember, questionAnswers } = body

        const nameStr = typeof name === 'string' ? name.trim() : ''
        const emailStr = typeof email === 'string' ? email.trim() : ''
        const kullStr =
            kull !== undefined && kull !== null && String(kull).trim() !== ''
                ? String(kull).trim()
                : ''
        const phoneStr = typeof phone === 'string' ? phone.trim() : ''
        const eventIdNum = Number(eventId)

        // Validate required fields (kull can be 0 in theory; do not use !kull)
        if (!nameStr || !emailStr || !kullStr || !Number.isInteger(eventIdNum) || eventIdNum < 1) {
            return NextResponse.json(
                { error: 'Navn, e-post, kull og eventId er påkrevd' },
                { status: 400 }
            )
        }

        /** Selvrapportert medlemskap; ikke påkrevd for påmelding, men lagres for admin. */
        const confirmedTramsMemberBool = confirmedTramsMember === true

        const kullNum = Number.parseInt(kullStr, 10)
        if (!Number.isFinite(kullNum)) {
            return NextResponse.json({ error: 'Ugyldig kull' }, { status: 400 })
        }

        const supabase = await createClient()
        // EventParticipants is not readable with the anon key (it holds contact and
        // health data), so the duplicate check, capacity counts and the write go
        // through the service-role client. This route does all validation itself.
        const db = createAdminClient()
        if (!db) {
            console.error('Event signup: SUPABASE_SERVICE_ROLE_KEY is not set')
            return NextResponse.json(
                { error: 'Kunne ikke melde deg på. Prøv igjen senere.' },
                { status: 500 }
            )
        }

        // Check if event exists and get details
        const { data: event, error: eventError } = await supabase
            .from('Events')
            .select('*')
            .eq('id', eventIdNum)
            .single()

        if (eventError || !event) {
            return NextResponse.json(
                { error: 'Arrangement ikke funnet' },
                { status: 404 }
            )
        }

        if (event.signup_undecided) {
            return NextResponse.json(
                { error: 'Påmelding er ikke tilgjengelig for dette arrangementet ennå' },
                { status: 400 }
            )
        }

        if (event.date_unspecified) {
            return NextResponse.json(
                { error: 'Påmelding er ikke tilgjengelig før dato er fastsatt' },
                { status: 400 }
            )
        }

        if (event.require_phone && !phoneStr) {
            return NextResponse.json(
                { error: 'Telefonnummer er påkrevd for dette arrangementet' },
                { status: 400 }
            )
        }

        if (!isKullAllowed(kullNum, event.allowed_kull)) {
            return NextResponse.json(
                { error: `Kull ${kullNum} kan ikke melde seg på dette arrangementet` },
                { status: 400 }
            )
        }

        const answerCheck = validateSignupAnswers(
            parseSignupQuestions(event.signup_questions),
            questionAnswers
        )
        if ('error' in answerCheck) {
            return NextResponse.json({ error: answerCheck.error }, { status: 400 })
        }
        const answers = answerCheck.answers

        const kullPools = parseKullPools(event.kull_pools)

        const now = new Date()

        if (event.reg_opens) {
            const opensAt = new Date(event.reg_opens)
            if (now < opensAt) {
                return NextResponse.json(
                    { error: 'Påmeldingen er ikke åpnet ennå' },
                    { status: 400 }
                )
            }
        }

        // Check registration deadline
        if (event.reg_deadline) {
            const deadline = new Date(event.reg_deadline)
            if (now > deadline) {
                return NextResponse.json(
                    { error: 'Påmeldingsfristen har gått ut' },
                    { status: 400 }
                )
            }
        }

        const { data: existingParticipant } = await db
            .from('EventParticipants')
            .select('id, status')
            .eq('eventId', eventIdNum)
            .eq('email', emailStr)
            .maybeSingle()

        if (existingParticipant) {
            if (existingParticipant.status !== 'waitlist') {
                return NextResponse.json(
                    { error: 'Du er allerede påmeldt dette arrangementet' },
                    { status: 400 }
                )
            }

            let confirmedKull: (number | null)[] = []
            if (event.max_attendees) {
                const { kull: rows, error: countError } = await confirmedParticipantKull(
                    db,
                    eventIdNum
                )
                if (countError || !rows) {
                    console.error('Error counting participants (promote):', countError)
                } else {
                    confirmedKull = rows
                }
                if (!hasFreeSpotForKull(event.max_attendees, kullPools, confirmedKull, kullNum)) {
                    return NextResponse.json(
                        {
                            error: 'Arrangementet er fortsatt fullt. Du står fortsatt på venteliste.',
                        },
                        { status: 400 }
                    )
                }
            }

            const { data: waitlistRows, error: waitlistError } = await db
                .from('EventParticipants')
                .select('id, kull')
                .eq('eventId', eventIdNum)
                .eq('status', 'waitlist')
                .order('created_at', { ascending: true })

            if (waitlistError) {
                console.error('Error loading waitlist:', waitlistError)
                return NextResponse.json(
                    { error: 'Kunne ikke verifisere venteliste. Prøv igjen senere.' },
                    { status: 500 }
                )
            }

            // With reserved spots, the free spot may only fit some kull: the first in line
            // is the earliest waitlisted participant whose kull can take it.
            const firstInLine = waitlistRows?.find(
                (w) =>
                    w.id === existingParticipant.id ||
                    w.kull == null ||
                    hasFreeSpotForKull(event.max_attendees, kullPools, confirmedKull, w.kull)
            )

            if (!firstInLine) {
                return NextResponse.json(
                    { error: 'Kunne ikke verifisere venteliste. Prøv igjen senere.' },
                    { status: 500 }
                )
            }

            if (firstInLine.id !== existingParticipant.id) {
                return NextResponse.json(
                    {
                        error: 'Du er ikke først på ventelisten. Vent til det er din tur.',
                    },
                    { status: 400 }
                )
            }

            const allergiesValue =
                typeof allergies === 'string' && allergies.trim() !== ''
                    ? allergies.trim()
                    : null

            const { data: participant, error: updateError } = await db
                .from('EventParticipants')
                .update({
                    name: nameStr,
                    email: emailStr,
                    kull: kullNum,
                    phone: phoneStr || null,
                    allergies: allergiesValue,
                    status: 'confirmed',
                    confirmed_trams_member: confirmedTramsMemberBool,
                    question_answers: answers,
                })
                .eq('id', existingParticipant.id)
                .select()
                .single()

            if (updateError) {
                console.error('Error promoting from waitlist:', updateError)
                return NextResponse.json(
                    { error: 'Kunne ikke bekrefte plassen. Prøv igjen senere.' },
                    { status: 500 }
                )
            }

            if (shouldSendConfirmationEmailNow(event.confirmation_email_timing, event.confirmation_emails_sent_at)) {
                try {
                    await sendEventSignupEmail('confirmed', {
                        recipientName: nameStr,
                        recipientEmail: emailStr,
                        eventTitle: event.title || 'Arrangement',
                        eventSlug: event.slug,
                        startDatetime: event.start_datetime,
                        location: event.location,
                        regDeadline: event.reg_deadline,
                        contactEmail: event.contact_email,
                    })
                } catch (mailErr) {
                    console.error('Event signup confirmation email failed:', mailErr)
                }
            }

            return NextResponse.json({
                success: true,
                participant,
                registrationStatus: 'confirmed' as const,
                confirmationEmailTiming: event.confirmation_email_timing,
            })
        }

        let status: 'confirmed' | 'waitlist' = 'confirmed'

        if (event.max_attendees) {
            const { kull: confirmedKull, error: countError } = await confirmedParticipantKull(
                db,
                eventIdNum
            )

            if (countError || !confirmedKull) {
                console.error('Error counting participants:', countError)
            } else if (
                !hasFreeSpotForKull(event.max_attendees, kullPools, confirmedKull, kullNum)
            ) {
                status = 'waitlist'
            }
        }

        // Insert participant
        const { data: participant, error: insertError } = await db
            .from('EventParticipants')
            .insert({
                name: nameStr,
                email: emailStr,
                kull: kullNum,
                phone: phoneStr || null,
                allergies:
                    typeof allergies === 'string' && allergies.trim() !== ''
                        ? allergies.trim()
                        : null,
                eventId: eventIdNum,
                status,
                confirmed_trams_member: confirmedTramsMemberBool,
                question_answers: answers,
            })
            .select()
            .single()

        if (insertError) {
            // Only code and message: details can hold the whole row (name, e-mail, allergies).
            console.error('Error inserting participant:', insertError.code, insertError.message)
            return NextResponse.json(
                { error: 'Kunne ikke melde deg på. Prøv igjen senere.' },
                { status: 500 }
            )
        }

        let waitlistQueuePosition: number | null = null
        if (status === 'waitlist' && participant) {
            const { count, error: countError } = await db
                .from('EventParticipants')
                .select('*', { count: 'exact', head: true })
                .eq('eventId', eventIdNum)
                .eq('status', 'waitlist')
                .lte('created_at', participant.created_at)

            if (countError) {
                console.error('Error counting waitlist spot:', countError)
            } else if (count !== null) {
                waitlistQueuePosition = count
            }
        }

        if (shouldSendConfirmationEmailNow(event.confirmation_email_timing, event.confirmation_emails_sent_at)) {
            try {
                await sendEventSignupEmail(status, {
                    recipientName: nameStr,
                    recipientEmail: emailStr,
                    eventTitle: event.title || 'Arrangement',
                    eventSlug: event.slug,
                    startDatetime: event.start_datetime,
                    location: event.location,
                    regDeadline: event.reg_deadline,
                    contactEmail: event.contact_email,
                    waitlistQueuePosition,
                })
            } catch (mailErr) {
                console.error('Event signup confirmation email failed:', mailErr)
            }
        }

        return NextResponse.json({
            success: true,
            participant,
            registrationStatus: status,
            confirmationEmailTiming: event.confirmation_email_timing,
        })
    } catch (error) {
        console.error('Error in signup API:', error)
        return NextResponse.json(
            { error: 'En uventet feil oppstod' },
            { status: 500 }
        )
    }
}
