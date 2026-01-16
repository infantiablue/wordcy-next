/**
 * Shared email styles for Wordcy transactional emails
 * Uses inline styles for maximum email client compatibility
 */

export const BASE_URL =
  process.env.NODE_ENV === 'production'
    ? 'https://wordcy.com'
    : 'http://localhost:3000'

// Wordcy brand colors (matching Tailwind config)
export const colors = {
  primary: '#b45309', // amber-700 (WCAG compliant)
  primaryHover: '#92400e', // amber-800
  text: '#1a1a1a',
  textSecondary: '#525f7f',
  textMuted: '#8898aa',
  background: '#f6f9fc',
  white: '#ffffff',
  border: '#e6ebf1',
}

// Shared style objects for React Email components
export const styles = {
  // Main container
  body: {
    backgroundColor: colors.background,
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Ubuntu, sans-serif',
    padding: '40px 0',
  },

  // Content container
  container: {
    backgroundColor: colors.white,
    maxWidth: '600px',
    margin: '0 auto',
    padding: '40px',
    borderRadius: '8px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },

  // Logo section
  logoSection: {
    textAlign: 'center',
    marginBottom: '32px',
  },

  logo: {
    width: '120px',
    height: 'auto',
  },

  // Typography
  heading: {
    color: colors.text,
    fontSize: '24px',
    fontWeight: '600',
    lineHeight: '1.3',
    margin: '0 0 24px 0',
  },

  text: {
    color: colors.textSecondary,
    fontSize: '16px',
    lineHeight: '1.6',
    margin: '0 0 16px 0',
  },

  textSmall: {
    color: colors.textMuted,
    fontSize: '14px',
    lineHeight: '1.5',
    margin: '0',
  },

  // Button
  button: {
    backgroundColor: colors.primary,
    color: colors.white,
    padding: '14px 28px',
    borderRadius: '6px',
    textDecoration: 'none',
    fontWeight: '600',
    fontSize: '16px',
    display: 'inline-block',
    textAlign: 'center',
  },

  buttonSection: {
    textAlign: 'center',
    margin: '32px 0',
  },

  // Divider
  hr: {
    borderColor: colors.border,
    borderWidth: '1px 0 0 0',
    margin: '32px 0',
  },

  // Footer
  footer: {
    color: colors.textMuted,
    fontSize: '14px',
    lineHeight: '1.5',
    marginTop: '32px',
    textAlign: 'center',
  },

  footerLink: {
    color: colors.primary,
    textDecoration: 'underline',
  },
}
