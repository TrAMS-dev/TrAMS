'use client'

import { useState, useEffect } from 'react'
import { Box, Heading, Input, Button, Stack, Center, Field, Text, Link, Alert, Spinner } from '@chakra-ui/react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'

// The email link lands here with ?code=..., which the Supabase browser client
// exchanges for a session on load. With that session we can set a new password.
export default function ResetPasswordPage() {
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    // undefined while loading, null when there is no usable session
    const [userEmail, setUserEmail] = useState<string | null | undefined>(undefined)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [done, setDone] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [supabase] = useState(() => createClient())
    const router = useRouter()

    useEffect(() => {
        // getUser waits for the client to finish exchanging the code in the URL
        // Supabase sends expired or used links back with error=... in the query or hash
        const linkFailed = /[?#&]error(_code)?=/.test(window.location.search + window.location.hash)
        supabase.auth.getUser().then(({ data: { user } }) => {
            setUserEmail(linkFailed || !user ? null : (user.email ?? ''))
            // Drop ?code=... from the address bar; it can only be used once
            if (window.location.search || window.location.hash) {
                window.history.replaceState(null, '', window.location.pathname)
            }
        })
    }, [supabase])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError(null)

        if (password !== confirmPassword) {
            setError('Passordene er ikke like.')
            return
        }

        setIsSubmitting(true)
        const { error } = await supabase.auth.updateUser({ password })
        setIsSubmitting(false)

        if (error) {
            setError(
                error.code === 'same_password'
                    ? 'Det nye passordet må være forskjellig fra det gamle.'
                    : error.code === 'weak_password'
                      ? 'Passordet er for svakt. Bruk minst 6 tegn.'
                      : 'Kunne ikke lagre nytt passord. Prøv igjen, eller be om en ny lenke.'
            )
            return
        }

        setDone(true)
        setTimeout(() => router.push('/admin'), 1500)
    }

    if (userEmail === undefined) {
        return (
            <Center minH="80vh" bg="gray.50">
                <Spinner size="xl" />
            </Center>
        )
    }

    return (
        <Center minH="80vh" bg="gray.50">
            <Box p={8} bg="white" rounded="lg" shadow="lg" maxW="md" w="full">
                <Heading size="xl" mb={6} textAlign="center" color="var(--color-primary)">
                    Nytt passord
                </Heading>

                {userEmail === null ? (
                    <Stack gap={4}>
                        <Alert.Root status="error">
                            <Alert.Indicator />
                            <Alert.Title>
                                Lenken er ugyldig eller utløpt. Be om en ny lenke, og åpne den i samme nettleser
                                som du ba om den fra.
                            </Alert.Title>
                        </Alert.Root>
                        <Center>
                            <Link href="/admin/forgot-password" color="var(--color-primary)" fontSize="sm">
                                Be om ny lenke
                            </Link>
                        </Center>
                    </Stack>
                ) : done ? (
                    <Alert.Root status="success">
                        <Alert.Indicator />
                        <Alert.Title>Passordet er oppdatert. Du sendes videre …</Alert.Title>
                    </Alert.Root>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <Stack gap={4}>
                            <Text fontSize="sm" color="gray.600">
                                Lag nytt passord for <strong>{userEmail}</strong>.
                            </Text>

                            {error && (
                                <Alert.Root status="error">
                                    <Alert.Indicator />
                                    <Alert.Title>{error}</Alert.Title>
                                </Alert.Root>
                            )}

                            <Field.Root>
                                <Field.Label>Nytt passord</Field.Label>
                                <Input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    minLength={6}
                                    autoComplete="new-password"
                                    placeholder="Min. 6 tegn"
                                />
                            </Field.Root>

                            <Field.Root>
                                <Field.Label>Gjenta passord</Field.Label>
                                <Input
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    required
                                    minLength={6}
                                    autoComplete="new-password"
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
                                Lagre nytt passord
                            </Button>

                            <Text textAlign="center" fontSize="sm">
                                <Link href="/admin/login" color="var(--color-primary)">Tilbake til innlogging</Link>
                            </Text>
                        </Stack>
                    </form>
                )}
            </Box>
        </Center>
    )
}
