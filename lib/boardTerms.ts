import { utcIsoToDatetimeLocalValue } from '@/lib/datetimeLocal'

/** The fields that decide whether a board member sits on the board now. */
type BoardTerm = {
    _id: string
    role?: string | null
    activeFrom?: string | null
    activeTo?: string | null
}

/**
 * Someone who started this many days after a member is on a later board. Shorter
 * gaps are late joiners or replacements on the same board.
 */
const LATER_BOARD_AFTER_DAYS = 180

/** Today's date in Oslo as YYYY-MM-DD, the format Sanity stores date fields in. */
export function osloToday(now = new Date()): string {
    return utcIsoToDatetimeLocalValue(now.toISOString()).slice(0, 10)
}

function addDays(date: string, days: number): string {
    const time = Date.parse(`${date}T00:00:00Z`)
    if (Number.isNaN(time)) return date
    return new Date(time + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

/**
 * Splits board members into the board that sits now (`current`, «Styret i TrAMS»
 * on /om-oss) and earlier boards (`former`, /om-oss/styret/tidligere-styrer).
 *
 * - Members whose «Aktiv fra» is after `today` are in neither list, so a new board
 *   can be entered ahead of time and takes over on its first day.
 * - In each role, whoever started most recently sits now. The people they
 *   replaced are former.
 * - After «Aktiv til», a member stays on until a later board has started (someone
 *   started at least LATER_BOARD_AFTER_DAYS after them), so the page isn't left
 *   without a board when the next one is entered late. A role the later board
 *   left empty then drops off.
 *
 * Both lists keep the order of `members`.
 */
export function splitBoardMembers<T extends BoardTerm>(
    members: T[],
    today: string = osloToday()
): { current: T[]; former: T[] } {
    const started = members.filter((m) => !m.activeFrom || m.activeFrom <= today)
    const roleOf = (m: T) => m.role || m._id
    const startOf = (m: T) => m.activeFrom ?? ''

    const latestStartByRole = new Map<string, string>()
    let newestStart = ''
    for (const m of started) {
        const latest = latestStartByRole.get(roleOf(m))
        if (latest === undefined || startOf(m) > latest) latestStartByRole.set(roleOf(m), startOf(m))
        if (startOf(m) > newestStart) newestStart = startOf(m)
    }

    const sitsNow = (m: T) => {
        if (startOf(m) !== latestStartByRole.get(roleOf(m))) return false
        if (!m.activeTo || m.activeTo >= today) return true
        return Boolean(m.activeFrom) && newestStart < addDays(startOf(m), LATER_BOARD_AFTER_DAYS)
    }

    return {
        current: started.filter(sitsNow),
        former: started.filter((m) => !sitsNow(m)),
    }
}
