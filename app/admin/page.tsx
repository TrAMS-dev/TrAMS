import { Box, Heading, Button, Flex } from '@chakra-ui/react'
import Link from 'next/link'
import type { Tables } from '@/types/supabase'
import { isEventPast } from '@/lib/eventDate'
import { requireApprovedUser } from '@/utils/supabase/requireApprovedUser'
import { createAdminClient } from '@/utils/supabase/admin'
import { AdminEventList, type AdminEventRow, type RegistrationStatus } from '@/components/admin/AdminEventList'

function getRegistrationStatus(event: Tables<'Events'>, now: Date): RegistrationStatus {
    if (event.signup_undecided) return 'undecided'
    if (event.reg_opens && now < new Date(event.reg_opens)) return 'not-open'
    if (event.reg_deadline && now > new Date(event.reg_deadline)) return 'closed'
    return 'open'
}

export default async function AdminDashboard() {
    const { supabase } = await requireApprovedUser()

    const { data: events, error } = await supabase
        .from('Events')
        .select('*')
        .order('start_datetime', { ascending: false })

    if (error) {
        console.error('Error fetching events:', error)
        return <Box>Feil ved henting av arrangementer</Box>
    }

    const eventList = events ?? []
    const eventIds = eventList.map((e) => e.id)

    /** Confirmed signups only (excludes waitlist) — same filter as arrangementer/[slug]. */
    const confirmedCountByEventId = new Map<number, number>()
    if (eventIds.length > 0) {
        const { data: participantRows, error: participantsError } = await supabase
            .from('EventParticipants')
            .select('eventId')
            .in('eventId', eventIds)
            .or('status.eq.confirmed,status.is.null')

        if (participantsError) {
            console.error('Error fetching participant counts:', participantsError)
        } else {
            for (const row of participantRows ?? []) {
                const eid = row.eventId
                if (eid == null) continue
                confirmedCountByEventId.set(eid, (confirmedCountByEventId.get(eid) ?? 0) + 1)
            }
        }
    }

    // Organizer names for the search field. Under RLS only admins can read other
    // people's profiles, so look them up with the service role. This page is
    // already limited to approved users, and only the name reaches the browser.
    const authorNameById = new Map<string, string>()
    const authorIds = Array.from(
        new Set(eventList.map((e) => e.author).filter((id): id is string => Boolean(id)))
    )
    const admin = createAdminClient()
    if (admin && authorIds.length > 0) {
        const { data: authors, error: authorsError } = await admin
            .from('profiles')
            .select('id, full_name, email')
            .in('id', authorIds)

        if (authorsError) {
            console.error('Error fetching event organizers:', authorsError)
        } else {
            for (const author of authors ?? []) {
                const name = author.full_name?.trim() || author.email?.trim()
                if (name) authorNameById.set(author.id, name)
            }
        }
    }

    const now = new Date()
    const rows: AdminEventRow[] = eventList.map((event) => ({
        event,
        authorName: event.author ? authorNameById.get(event.author) ?? null : null,
        confirmed: confirmedCountByEventId.get(event.id) ?? 0,
        isPast: isEventPast(event, now),
        registrationStatus: getRegistrationStatus(event, now),
    }))

    return (
        <Box>
            <Flex justify="space-between" align="center" mb={6}>
                <Heading size="xl">Arrangementer</Heading>
                <Link href="/admin/arrangement/ny">
                    <Button bg="var(--color-primary)" color="white">
                        + Nytt Arrangement
                    </Button>
                </Link>
            </Flex>

            <AdminEventList rows={rows} />
        </Box>
    )
}
