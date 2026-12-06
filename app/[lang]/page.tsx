import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Box, Button, Container, Flex, Heading, HStack, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import Logo from "@/components/layout/Logo";
import LanguageSwitch from "@/components/layout/LanguageSwitch";
import { isLocale } from "@/i18n/config";
import { dictionaryFor } from "@/i18n/dictionaries";

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionaryFor(lang);

  return (
    <Box minH="100vh" bg="app.background">
      <Container maxW="6xl">
        <Flex h={16} align="center" justify="space-between">
          <Logo />
          <HStack gap={2}>
            <LanguageSwitch />
            <Button asChild variant="ghost">
              <NextLink href={`/${lang}/login`}>{t.common.signIn}</NextLink>
            </Button>
            <Button asChild colorPalette="brand">
              <NextLink href={`/${lang}/signup`}>{t.landing.getStarted}</NextLink>
            </Button>
          </HStack>
        </Flex>

        <Stack gap={6} py={{ base: 16, md: 28 }} maxW="3xl">
          <Heading as="h1" size={{ base: "4xl", md: "6xl" }} lineHeight="1.15" letterSpacing="tight">
            {t.landing.hero}
          </Heading>
          <Text fontSize={{ base: "lg", md: "xl" }} color="app.muted">
            {t.landing.intro}
          </Text>
          <HStack gap={3} flexWrap="wrap">
            <Button asChild colorPalette="brand" size="lg">
              <NextLink href={`/${lang}/signup`}>{t.landing.cta}</NextLink>
            </Button>
            <Button asChild variant="outline" size="lg">
              <NextLink href={`/${lang}/login`}>{t.landing.haveAccount}</NextLink>
            </Button>
          </HStack>
        </Stack>

        <SimpleGrid columns={{ base: 1, md: 3 }} gap={6} pb={24}>
          {t.landing.features.map((f) => (
            <Box key={f.title} p={6} bg="app.surface" rounded="xl" borderWidth="1px" borderColor="app.border">
              <Text fontWeight="semibold" fontSize="lg">
                {f.title}
              </Text>
              <Text mt={2} color="app.muted">
                {f.body}
              </Text>
            </Box>
          ))}
        </SimpleGrid>
      </Container>
    </Box>
  );
}
