import NextLink from "next/link";
import { Box, Button, Container, Flex, Heading, HStack, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import Logo from "../components/layout/Logo";

const FEATURES = [
  {
    title: "Size your system",
    body: "Tell us your bill and appliances and get a suggested solar system size for your home or farm.",
  },
  {
    title: "Watch it live",
    body: "Connect your inverter or meter and see solar, load, grid and battery power as it happens.",
  },
  {
    title: "Count the savings",
    body: "Each month we price your energy with your own tariff and show what solar saved you.",
  },
];

export default function Home() {
  return (
    <Box minH="100vh" bg="app.background">
      <Container maxW="6xl">
        <Flex h={16} align="center" justify="space-between">
          <Logo />
          <HStack gap={2}>
            <Button asChild variant="ghost">
              <NextLink href="/login">Sign in</NextLink>
            </Button>
            <Button asChild colorPalette="brand">
              <NextLink href="/signup">Get started</NextLink>
            </Button>
          </HStack>
        </Flex>

        <Stack gap={6} py={{ base: 16, md: 28 }} maxW="3xl">
          <Heading as="h1" size={{ base: "4xl", md: "6xl" }} lineHeight="1.05" letterSpacing="tight">
            Save money. Save the planet.
          </Heading>
          <Text fontSize={{ base: "lg", md: "xl" }} color="app.muted">
            Renewable Buddy helps you plan a solar system and then shows, month by month, how much it saves you.
          </Text>
          <HStack gap={3}>
            <Button asChild colorPalette="brand" size="lg">
              <NextLink href="/signup">Get your free solar plan</NextLink>
            </Button>
            <Button asChild variant="outline" size="lg">
              <NextLink href="/login">I have an account</NextLink>
            </Button>
          </HStack>
        </Stack>

        <SimpleGrid columns={{ base: 1, md: 3 }} gap={6} pb={24}>
          {FEATURES.map((f) => (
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
