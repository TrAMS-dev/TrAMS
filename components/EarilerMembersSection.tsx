'use client';

import { useEffect, useState } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { SectionHeading } from '@/components/Typography';
import { BOARD_MEMBERS_QUERY } from '@/sanity/lib/queries';
import { client } from '@/sanity/lib/client';
import { BoardMember } from '@/types/sanity.types';
import BoardMemberCard from '@/components/BoardMemberCard';
import { splitBoardMembers } from '@/lib/boardTerms';

export default function EarilerMembersSection() {
    const [groupedMembers, setGroupedMembers] = useState<Record<string, BoardMember[]>>({});
    const [sortedPeriods, setSortedPeriods] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        client.fetch<BoardMember[]>(BOARD_MEMBERS_QUERY)
            .then((members) => {
                const groups: Record<string, BoardMember[]> = {};

                // Every board that has started, the one that sits now included.
                // Members entered ahead of time appear on their «Aktiv fra».
                const { current, former } = splitBoardMembers(members);
                const started = new Set([...current, ...former]);
                members.filter((member) => started.has(member)).forEach((member) => {
                    if (!member.activeFrom || !member.activeTo) return;

                    const fromYear = new Date(member.activeFrom).getFullYear().toString().slice(-2);
                    const toYear = new Date(member.activeTo).getFullYear().toString().slice(-2);
                    const period = `${fromYear}/${toYear}`;

                    if (!groups[period]) {
                        groups[period] = [];
                    }
                    groups[period].push(member);
                });

                // Sort periods descending (e.g. 25/26 before 24/25)
                const periods = Object.keys(groups).sort((a, b) => {
                    const [aStart] = a.split('/').map(Number);
                    const [bStart] = b.split('/').map(Number);
                    return bStart - aStart;
                });

                setGroupedMembers(groups);
                setSortedPeriods(periods);
                setLoading(false);
            })
            .catch((err) => {
                console.error("Failed to fetch board members:", err);
                setLoading(false);
            });
    }, []);



    return (
        <>
            {loading && (
                <Text textAlign="center">Laster...</Text>
            )}
            {!loading && sortedPeriods.length === 0 ? (
                <Text textAlign="center">Ingen tidligere styremedlemmer funnet.</Text>
            ) : (
                sortedPeriods.map((period) => (
                    <Box key={period} _notFirst={{ mt: 16 }}>
                        <SectionHeading mt={0}>
                            Styret {period}
                        </SectionHeading>
                        <Flex flexWrap="wrap" gap={8} justify="center">
                            {groupedMembers[period].map((member) => (
                                <BoardMemberCard key={member._id} member={member} href={`/om-oss/styret/tidligere-styrer/${member.slug?.current || ''}`} />
                            ))}
                        </Flex>
                    </Box>
                ))
            )}
        </>
    );
}