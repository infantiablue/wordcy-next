import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
  Button,
  Hr,
} from '@react-email/components'
import { styles, BASE_URL } from './styles'

/**
 * Welcome email sent to new users after OAuth signup.
 *
 * Sharer-positioned: leads with the share-image workflow, NOT auto-post claims
 * (auto-post feature is deferred). CTA goes to /quotes (compose surface),
 * not /explore. Personal voice, signed by the founder.
 *
 * @param {Object} props
 * @param {string} props.name - User's display name (defaults to 'there')
 */
export default function WelcomeEmail({ name = 'there' }) {
  const previewText = `Welcome to Wordcy, ${name}. Your first share-image is one quote away.`

  return (
    <Html>
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          {/* Logo */}
          <Section style={styles.logoSection}>
            <Img
              src={`${BASE_URL}/logo.webp`}
              alt="Wordcy"
              width="120"
              height="auto"
              style={styles.logo}
            />
          </Section>

          {/* Main content */}
          <Heading style={styles.heading}>Hey {name},</Heading>

          <Text style={styles.text}>Welcome to Wordcy.</Text>

          <Text style={styles.text}>
            Quick start: paste any quote you love into your library, pick a
            topic or emotion, and Wordcy generates a typeset share-image you
            can post to Pinterest, X, Instagram, anywhere.
          </Text>

          {/* CTA Button */}
          <Section style={styles.buttonSection}>
            <Button href={`${BASE_URL}/quotes`} style={styles.button}>
              Open your library
            </Button>
          </Section>

          <Text style={styles.text}>
            Have a quote in mind already? Paste it now.
          </Text>

          <Hr style={styles.hr} />

          {/* Footer */}
          <Text style={styles.footer}>
            Truong
            <br />
            <span style={{ opacity: 0.7 }}>Wordcy</span>
          </Text>

          <Text style={styles.text}>
            PS: If you have feedback on Wordcy &mdash; what&apos;s missing,
            what&apos;s off, what you wish it did &mdash; just reply. I read
            every one.
          </Text>

          <Text style={{ ...styles.textSmall, textAlign: 'center' }}>
            <Link href={BASE_URL} style={styles.footerLink}>
              wordcy.com
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  )
}
