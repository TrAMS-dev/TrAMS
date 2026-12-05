'use client'

import { useState } from 'react'
import { Box, Heading, Input, Button, Stack, Center, Field, Text, Link, Alert } from '@chakra-ui/react'
import { createClient } from '@/utils/supabase/client'

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [sent, setSent] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const supabase = createClient()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError(null)
        setIsSubmitting(true)

        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/admin/reset-password`,
        })

        setIsSubmitting(false)

        // Supabase doesn't reveal whether the address exists, so the only errors
        // here are things like rate limits or network problems.
        if (error) {
            setError(
                error.status === 429
                    ? 'For mange forsøk. Vent litt og prøv igjen.'
                    : 'Kunne ikke sende e-post. Prøv igjen senere.'
            )
            return
        }

        setSent(true)
    }

    return (
        <Center minH="80vh" bg="gray.50">
            <Box p={8} bg="white" rounded="lg" shadow="lg" maxW="md" w="full">
                <Heading size="xl" mb={6} textAlign="center" color="var(--color-primary)">
                    Glemt passord
                </Heading>

                {sent ? (
                    <Stack gap={4}>
                        <Alert.Root status="success">
                            <Alert.Indicator />
                            <Alert.Title>
                                Hvis det finnes en konto for {email}, har vi sendt en lenke for å lage nytt passord.
                                Sjekk innboksen (og søppelpost).
                            </Alert.Title>
                        </Alert.Root>
                        <Center>
                            <Link href="/admin/login" color="var(--color-primary)" fontSize="sm">
                                Tilbake til innlogging
                            </Link>
                        </Center>
                    </Stack>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <Stack gap={4}>
                            <Text fontSize="sm" color="gray.600">
                                Skriv inn e-postadressen din, så sender vi deg en lenke for å lage nytt passord.
                            </Text>

                            {error && (
                                <Alert.Root status="error">
                                    <Alert.Indicator />
                                    <Alert.Title>{error}</Alert.Title>
                                </Alert.Root>
                            )}

                            <Field.Root>
                                <Field.Label>E-post</Field.Label>
                                <Input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    placeholder="din@epost.no"
                                />
                            </Field.Root>

                            <Button
                                type="submit"
                                loading={isSubmitting}
                                bg="var(--color-primary)"
                                color="white"
                                width="full"
                                mt={4}
                            >
                                Send lenke
                            </Button>

                            <Center>
                                <Link href="/admin/login" color="var(--color-primary)" fontSize="sm">
                                    Tilbake til innlogging
                                </Link>
                            </Center>
                        </Stack>
                    </form>
                )}
            </Box>
        </Center>
    )
}
