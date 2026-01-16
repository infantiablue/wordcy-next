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
import { styles, colors, BASE_URL } from './styles'

/**
 * Welcome email sent to new users after OAuth signup
 * @param {Object} props
 * @param {string} props.name - User's display name (defaults to 'there')
 */
export default function WelcomeEmail({ name = 'there' }) {
  const previewText = `Welcome to Wordcy, ${name}! Start collecting your favorite quotes.`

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
          <Heading style={styles.heading}>Welcome to Wordcy, {name}!</Heading>

          <Text style={styles.text}>
            We&apos;re excited to have you join our community of book lovers
            and quote collectors.
          </Text>

          <Text style={styles.text}>
            Wordcy helps you save and organize your favorite quotes from books.
            Whether you&apos;re building a personal collection or discovering
            wisdom from the community, we&apos;ve got you covered.
          </Text>

          {/* CTA Button */}
          <Section style={styles.buttonSection}>
            <Button href={`${BASE_URL}/explore`} style={styles.button}>
              Explore Quotes
            </Button>
          </Section>

          <Text style={styles.text}>Here&apos;s what you can do:</Text>

          <Text style={{ ...styles.text, marginLeft: '16px' }}>
            <strong>Save quotes</strong> - Capture memorable passages from your
            reading
            <br />
            <strong>Organize by book</strong> - Keep your quotes neatly grouped
            <br />
            <strong>Share publicly</strong> - Inspire others with your favorite
            words
            <br />
            <strong>Discover new reads</strong> - Explore quotes from the
            community
          </Text>

          <Hr style={styles.hr} />

          {/* Footer */}
          <Text style={styles.footer}>
            Happy reading!
            <br />
            <strong>The Wordcy Team</strong>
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
