'use client';

import { useState } from 'react';
import Image from 'next/image';
import { AspectRatio, Box, Button, Link as ChakraLink, Text } from '@chakra-ui/react';
import { Play } from 'lucide-react';

type Props = {
    videoId: string;
    title: string;
    /** Our own thumbnail (e.g. from Sanity). We never load YouTube's thumbnail before consent. */
    thumbnailUrl?: string | null;
};

/**
 * YouTube player that loads nothing from YouTube until the visitor clicks play.
 * Embedding YouTube directly sets third-party cookies on page load, which needs
 * consent under ekomloven § 2-7b. The click is that consent, and we use the
 * youtube-nocookie.com domain to keep what YouTube stores to a minimum.
 */
export function YouTubeEmbed({ videoId, title, thumbnailUrl }: Props) {
    const [loaded, setLoaded] = useState(false);

    if (loaded) {
        return (
            <AspectRatio ratio={16 / 9}>
                <iframe
                    src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`}
                    title={title}
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                    style={{ border: 'none' }}
                />
            </AspectRatio>
        );
    }

    return (
        <AspectRatio ratio={16 / 9}>
            <Box position="relative" bg="gray.900" color="white">
                {thumbnailUrl && (
                    <Image
                        src={thumbnailUrl}
                        alt=""
                        fill
                        style={{ objectFit: 'cover', opacity: 0.35 }}
                    />
                )}
                <Box
                    position="relative"
                    display="flex"
                    flexDirection="column"
                    alignItems="center"
                    justifyContent="center"
                    gap={3}
                    p={6}
                    textAlign="center"
                    width="100%"
                    height="100%"
                >
                    <Button
                        onClick={() => setLoaded(true)}
                        colorPalette="red"
                        size="lg"
                        aria-label={`Spill av videoen «${title}»`}
                    >
                        <Play size={20} /> Spill av video
                    </Button>
                    <Text fontSize="sm" maxW="sm" opacity={0.9}>
                        Videoen lastes fra YouTube (Google), som kan lagre informasjonskapsler
                        når du trykker spill av.{' '}
                        <ChakraLink
                            href={`https://www.youtube.com/watch?v=${videoId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            color="white"
                            textDecoration="underline"
                        >
                            Se den på YouTube
                        </ChakraLink>
                    </Text>
                </Box>
            </Box>
        </AspectRatio>
    );
}
