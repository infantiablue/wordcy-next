/**
 * Regression tests for the welcome email body.
 *
 * Locks the sharer-positioned launch copy. If a future edit accidentally
 * reintroduces saver-language or auto-post claims (the feature is deferred
 * for launch), these tests fire before the regression ships.
 *
 * Owner: this test was added by /plan-eng-review on 2026-04-26 as part of
 * the launch rebrand. Update the assertions intentionally if the launch copy
 * itself changes — do NOT edit forbidden-phrase assertions to make a test
 * pass without thinking.
 */

// Using react-dom/server (sync) instead of @react-email/render (async) to
// avoid Jest's ESM dynamic-import flag requirement. renderToStaticMarkup is
// sufficient for text-content regression assertions — we don't need
// React Email's pixel-precise measurement for these tests.
import { renderToStaticMarkup } from 'react-dom/server'
import WelcomeEmail from '@/lib/emails/welcome'

const renderEmail = (props = {}) => renderToStaticMarkup(WelcomeEmail(props))

describe('WelcomeEmail component', () => {
  describe('sharer-positioned launch copy (regression guard)', () => {
    it('renders to a string of HTML', () => {
      const html = renderEmail({ name: 'there' })
      expect(typeof html).toBe('string')
      expect(html.length).toBeGreaterThan(100)
    })

    it('contains the locked sharer-positioned key phrases', () => {
      const html = renderEmail({ name: 'there' })

      // Welcome / personal voice
      expect(html).toMatch(/welcome to wordcy/i)
      expect(html).toMatch(/hey there/i)

      // Workflow phrasing — share-image generation, anywhere
      expect(html).toMatch(/share-image/i)
      expect(html).toMatch(/topic|emotion/i)
      expect(html).toMatch(/pinterest/i)

      // PS reply invitation (real-conversation re-engagement hook)
      expect(html).toMatch(/just reply/i)
    })

    it('points the primary CTA at /quotes (compose surface, not /explore)', async () => {
      const html = renderEmail({ name: 'there' })

      // CTA URL must include /quotes — that's the sharer compose surface
      expect(html).toMatch(/href="[^"]*\/quotes"/)

      // Button label
      expect(html).toMatch(/open your library/i)
    })

    it('does NOT contain auto-post claims (auto-post feature is deferred)', async () => {
      const html = renderEmail({ name: 'there' })

      // These phrases must never appear until auto-post feature is shipped.
      // If you add auto-post to the welcome email, you must also re-enable
      // the feature itself AND update this test intentionally.
      expect(html).not.toMatch(/auto.?post/i)
      expect(html).not.toMatch(/automated posting/i)
      expect(html).not.toMatch(/scheduled posting/i)
      expect(html).not.toMatch(/automation/i)
    })

    it('does NOT contain stale saver-positioned phrases', async () => {
      const html = renderEmail({ name: 'there' })

      // These were the old saver-positioned welcome email phrases.
      // Reverting to any of these means the rebrand regressed silently.
      expect(html).not.toMatch(/community of book lovers and quote collectors/i)
      expect(html).not.toMatch(/the wordcy team/i)
      expect(html).not.toMatch(/explore quotes/i)
      expect(html).not.toMatch(/discover wisdom from the community/i)
    })

    it('uses the provided name in the greeting', () => {
      const html = renderEmail({ name: 'Marcus' })
      expect(html).toMatch(/hey marcus/i)
    })

    it('falls back to "there" when name is omitted', () => {
      const html = renderEmail({})
      expect(html).toMatch(/hey there/i)
    })
  })
})
