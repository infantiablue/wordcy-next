import {
  validateUsername,
  USERNAME_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
  USERNAME_PATTERN,
  RESERVED_USERNAMES,
} from '@/lib/constants/username'

describe('validateUsername', () => {
  describe('valid usernames', () => {
    it('should accept valid lowercase username', () => {
      const result = validateUsername('johndoe')
      expect(result.valid).toBe(true)
      expect(result.error).toBeNull()
      expect(result.normalized).toBe('johndoe')
    })

    it('should accept username with numbers', () => {
      const result = validateUsername('john123')
      expect(result.valid).toBe(true)
      expect(result.normalized).toBe('john123')
    })

    it('should accept username with underscores', () => {
      const result = validateUsername('john_doe_123')
      expect(result.valid).toBe(true)
      expect(result.normalized).toBe('john_doe_123')
    })

    it('should normalize uppercase to lowercase', () => {
      const result = validateUsername('JohnDoe')
      expect(result.valid).toBe(true)
      expect(result.normalized).toBe('johndoe')
    })

    it('should trim whitespace', () => {
      const result = validateUsername('  johndoe  ')
      expect(result.valid).toBe(true)
      expect(result.normalized).toBe('johndoe')
    })

    it('should accept minimum length username', () => {
      const result = validateUsername('abc')
      expect(result.valid).toBe(true)
      expect(result.normalized).toBe('abc')
    })

    it('should accept maximum length username', () => {
      const username = 'a'.repeat(USERNAME_MAX_LENGTH)
      const result = validateUsername(username)
      expect(result.valid).toBe(true)
      expect(result.normalized).toBe(username)
    })
  })

  describe('invalid usernames - empty/missing', () => {
    it('should reject empty string', () => {
      const result = validateUsername('')
      expect(result.valid).toBe(false)
      expect(result.error).toBe('Username is required')
      expect(result.normalized).toBeNull()
    })

    it('should reject whitespace only', () => {
      const result = validateUsername('   ')
      expect(result.valid).toBe(false)
      expect(result.error).toBe('Username is required')
    })

    it('should reject null', () => {
      const result = validateUsername(null)
      expect(result.valid).toBe(false)
      expect(result.error).toBe('Username is required')
    })

    it('should reject undefined', () => {
      const result = validateUsername(undefined)
      expect(result.valid).toBe(false)
      expect(result.error).toBe('Username is required')
    })
  })

  describe('invalid usernames - length', () => {
    it('should reject username shorter than minimum', () => {
      const result = validateUsername('ab')
      expect(result.valid).toBe(false)
      expect(result.error).toBe(
        `Username must be at least ${USERNAME_MIN_LENGTH} characters`
      )
    })

    it('should reject username longer than maximum', () => {
      const username = 'a'.repeat(USERNAME_MAX_LENGTH + 1)
      const result = validateUsername(username)
      expect(result.valid).toBe(false)
      expect(result.error).toBe(
        `Username must be at most ${USERNAME_MAX_LENGTH} characters`
      )
    })
  })

  describe('invalid usernames - pattern', () => {
    it('should reject username with spaces', () => {
      const result = validateUsername('john doe')
      expect(result.valid).toBe(false)
      expect(result.error).toBe(
        'Username can only contain letters, numbers, and underscores'
      )
    })

    it('should reject username with special characters', () => {
      const result = validateUsername('john@doe')
      expect(result.valid).toBe(false)
      expect(result.error).toBe(
        'Username can only contain letters, numbers, and underscores'
      )
    })

    it('should reject username with hyphens', () => {
      const result = validateUsername('john-doe')
      expect(result.valid).toBe(false)
      expect(result.error).toBe(
        'Username can only contain letters, numbers, and underscores'
      )
    })

    it('should reject username with dots', () => {
      const result = validateUsername('john.doe')
      expect(result.valid).toBe(false)
      expect(result.error).toBe(
        'Username can only contain letters, numbers, and underscores'
      )
    })

    it('should accept valid username with trailing underscore', () => {
      // Valid username with underscore at end
      const result = validateUsername('john_doe_')
      expect(result.valid).toBe(true)
      expect(result.normalized).toBe('john_doe_')
    })
  })

  describe('reserved usernames', () => {
    it('should reject "admin" as reserved', () => {
      const result = validateUsername('admin')
      expect(result.valid).toBe(false)
      expect(result.error).toBe('This username is reserved')
    })

    it('should reject "api" as reserved', () => {
      const result = validateUsername('api')
      expect(result.valid).toBe(false)
      expect(result.error).toBe('This username is reserved')
    })

    it('should reject "dashboard" as reserved', () => {
      const result = validateUsername('dashboard')
      expect(result.valid).toBe(false)
      expect(result.error).toBe('This username is reserved')
    })

    it('should reject "wordcy" as reserved', () => {
      const result = validateUsername('wordcy')
      expect(result.valid).toBe(false)
      expect(result.error).toBe('This username is reserved')
    })

    it('should reject reserved usernames case-insensitively', () => {
      const result = validateUsername('ADMIN')
      expect(result.valid).toBe(false)
      expect(result.error).toBe('This username is reserved')
    })

    it('should have all expected reserved usernames', () => {
      const expectedReserved = [
        'admin',
        'api',
        'auth',
        'dashboard',
        'explore',
        'login',
        'profile',
        'settings',
        'wordcy',
        'zen',
      ]

      expectedReserved.forEach((username) => {
        expect(RESERVED_USERNAMES).toContain(username)
      })
    })
  })

  describe('constants', () => {
    it('should have correct minimum length', () => {
      expect(USERNAME_MIN_LENGTH).toBe(3)
    })

    it('should have correct maximum length', () => {
      expect(USERNAME_MAX_LENGTH).toBe(20)
    })

    it('should have valid pattern regex', () => {
      expect(USERNAME_PATTERN.test('valid_username123')).toBe(true)
      expect(USERNAME_PATTERN.test('invalid-username')).toBe(false)
      expect(USERNAME_PATTERN.test('invalid username')).toBe(false)
    })
  })
})
