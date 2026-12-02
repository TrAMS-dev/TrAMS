import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import BoardRoleView from '@/components/BoardRoleView'
import { RichText } from '@/components/Typography'
import { client } from '@/sanity/lib/client'
import { BOARD_ROLE_PAGE_QUERY } from '@/sanity/lib/queries'
import { osloToday } from '@/lib/boardTerms'

// Who holds a role depends on today's date, so a board entered ahead of time
// takes over here within an hour of its first day, not only after the next edit in Sanity
export const revalidate = 3600

type Props = {
    params: Promise<{ role: string }>
}

async function getBoardRole(slug: string) {
    return client.fetch(BOARD_ROLE_PAGE_QUERY, { slug: slug.toLowerCase(), today: osloToday() })
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { role } = await params
    const boardRole = await getBoardRole(role)

    if (!boardRole?.title) {
        return { title: 'Fant ikke vervet' }
    }

    return {
        title: boardRole.title,
        description: `${boardRole.title} i TrAMS - Trondheim Akuttmedisinske Studentforening`,
    }
}

export default async function BoardRolePage({ params }: Props) {
    const { role } = await params
    const boardRole = await getBoardRole(role)

    if (!boardRole?.member) {
        notFound()
    }

    return (
        <BoardRoleView heading={boardRole.title} member={boardRole.member}>
            <RichText value={boardRole.description} />
        </BoardRoleView>
    )
}
