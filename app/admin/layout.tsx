'use client'

import { useState } from 'react'
import { Box, Flex, Heading, Link, Container, Spinner, IconButton, VStack } from '@chakra-ui/react'
import { MenuIcon, Settings, XIcon } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { usePathname } from 'next/navigation'

// Below this breakpoint the nav links collapse into a toggleable menu.
const NAV_BREAKPOINT = 'xl'

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const { isAdmin, canViewBookings, userName, isAuthenticated, isLoading } = useAuth()
    const pathname = usePathname()
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const isAuthPage = ['/admin/login', '/admin/register', '/admin/forgot-password', '/admin/reset-password'].some(
        (path) => pathname?.startsWith(path)
    )

    const navLinks = [
        { href: '/admin/', label: 'Oversikt' },
        { href: '/admin/oppmote', label: 'Oppmøte' },
        { href: '/admin/tilbakemeldingsmaler', label: 'Tilbakemeldingsmaler' },
        ...(isAdmin
            ? [
                { href: '/admin/studio', label: 'Rediger nettsideinnhold' },
                { href: '/admin/users', label: 'Brukere' },
            ]
            : []),
        ...(canViewBookings ? [{ href: '/admin/kursbestillinger', label: 'Kursbestillinger' }] : []),
        { href: '/', label: 'Tilbake til hovedsiden' },
    ]

    const closeMenu = () => setIsMenuOpen(false)

    return (
        <>
            {
                isLoading ? (
                    <Box w="100%" h="100%" display="flex" justifyContent="center" alignItems="center">
                        <Spinner size="xl" />
                    </Box>
                ) : (
                    <Box minH="100vh" bg="gray.50">
                        {/* Admin Navbar - Only show if authenticated AND not on auth pages */}
                        {!isLoading && isAuthenticated && !isAuthPage && (
                            <Box bg="white" shadow="sm" borderBottom="1px solid" borderColor="gray.200">
                                <Container maxW="container.xl">
                                    <Flex h={16} align="center" justify="space-between" gap={4}>
                                        <Flex align="center" gap={8} minW={0}>
                                            <Link href="/admin" flexShrink={0} onClick={closeMenu}>
                                                <Heading size="md" color="var(--color-primary)">
                                                    TrAMS Admin
                                                </Heading>
                                            </Link>
                                            <Flex gap={6} display={{ base: 'none', [NAV_BREAKPOINT]: 'flex' }}>
                                                {navLinks.map((link) => (
                                                    <Link
                                                        key={link.href}
                                                        href={link.href}
                                                        fontWeight="medium"
                                                        _hover={{ color: 'var(--color-primary)' }}
                                                    >
                                                        {link.label}
                                                    </Link>
                                                ))}
                                            </Flex>
                                        </Flex>
                                        <Flex align="center" gap={2} flexShrink={0}>
                                            <Box
                                                fontWeight="medium"
                                                fontSize="sm"
                                                color="gray.900"
                                                display={{ base: 'none', sm: 'block' }}
                                            >
                                                {userName}
                                            </Box>
                                            <Link
                                                href="/admin/innstillinger"
                                                aria-label="Innstillinger"
                                                title="Innstillinger"
                                                p={2}
                                                rounded="md"
                                                color={pathname?.startsWith('/admin/innstillinger') ? 'var(--color-primary)' : 'gray.600'}
                                                _hover={{ color: 'var(--color-primary)', bg: 'gray.100' }}
                                                onClick={closeMenu}
                                            >
                                                <Settings size={20} />
                                            </Link>
                                            <IconButton
                                                aria-label={isMenuOpen ? 'Lukk meny' : 'Åpne meny'}
                                                aria-expanded={isMenuOpen}
                                                aria-controls="admin-mobile-nav"
                                                variant="ghost"
                                                color="gray.600"
                                                display={{ base: 'inline-flex', [NAV_BREAKPOINT]: 'none' }}
                                                onClick={() => setIsMenuOpen((open) => !open)}
                                            >
                                                {isMenuOpen ? <XIcon size={20} /> : <MenuIcon size={20} />}
                                            </IconButton>
                                        </Flex>
                                    </Flex>
                                </Container>

                                {/* Collapsed nav for smaller screens */}
                                {isMenuOpen && (
                                    <Box
                                        id="admin-mobile-nav"
                                        display={{ base: 'block', [NAV_BREAKPOINT]: 'none' }}
                                        borderTop="1px solid"
                                        borderColor="gray.200"
                                    >
                                        <Container maxW="container.xl" py={2}>
                                            <VStack align="stretch" gap={0}>
                                                {userName && (
                                                    <Box
                                                        fontSize="sm"
                                                        color="gray.600"
                                                        py={2}
                                                        display={{ base: 'block', sm: 'none' }}
                                                    >
                                                        Innlogget som {userName}
                                                    </Box>
                                                )}
                                                {navLinks.map((link) => (
                                                    <Link
                                                        key={link.href}
                                                        href={link.href}
                                                        fontWeight="medium"
                                                        py={3}
                                                        _hover={{ color: 'var(--color-primary)' }}
                                                        onClick={closeMenu}
                                                    >
                                                        {link.label}
                                                    </Link>
                                                ))}
                                            </VStack>
                                        </Container>
                                    </Box>
                                )}
                            </Box>
                        )}

                        {/* Main Content */}
                        <Container maxW="container.xl" py={8}>
                            {children}
                        </Container>
                    </Box>
                )
            }
        </>
    )
}
