import { VALID_TOPICS } from '@/lib/constants/topics'

/**
 * SEO Topic Mapping Configuration
 *
 * Provides optimized H1 titles, meta titles, and descriptions for topic pages.
 * This "marketing overlay" transforms generic topic names into high-intent,
 * SEO-optimized content without changing URLs or database schema.
 *
 * Priority order for SEO content:
 * 1. Database override (topic.seo_title / topic.seo_description)
 * 2. This mapping config
 * 3. Generic fallback (e.g., "Best {Topic} Quotes for {Year}")
 *
 * IMPORTANT: Keys must match VALID_TOPICS in lib/constants/topics.js
 * A development-time assertion at the end of this file verifies sync.
 */

export const TOPIC_SEO_MAPPING = {
  // Core Themes
  love: {
    title: 'Slow Burn & Deep Romance',
    metaTitle: 'Best Slow Burn Romance Quotes from Literature',
    description:
      'Discover the most heart-wrenching quotes about longing, unrequited love, and deep connection from classic and contemporary literature.',
    keywords: ['slow burn quotes', 'literary romance', 'love quotes', 'romance quotes'],
    relatedTopics: ['heartbreak', 'friendship', 'family', 'happiness'],
  },
  life: {
    title: 'Life Lessons Worth Remembering',
    metaTitle: 'Timeless Life Quotes & Wisdom from Great Authors',
    description:
      'Explore profound quotes about life, living fully, and the lessons that shape us. Wisdom from literature to inspire your journey.',
    keywords: ['life quotes', 'life lessons', 'living quotes', 'wisdom about life'],
    relatedTopics: ['wisdom', 'time', 'change', 'purpose', 'truth'],
  },
  wisdom: {
    title: 'Timeless Wisdom & Ancient Insights',
    metaTitle: 'Best Wisdom Quotes from Philosophers & Authors',
    description:
      'Curated collection of wisdom quotes spanning centuries. From ancient philosophers to modern thinkers, find insights that endure.',
    keywords: ['wisdom quotes', 'philosophical wisdom', 'life advice', 'sage advice'],
    relatedTopics: ['stoicism', 'knowledge', 'truth', 'life'],
  },
  success: {
    title: 'Ambition, Grit & Winning',
    metaTitle: 'Quotes About Success, Ambition & Achievement',
    description:
      'Fuel your drive with powerful quotes about success, ambition, and the mindset of achievers. Words that inspire action.',
    keywords: ['success quotes', 'achievement quotes', 'ambition quotes', 'winning mindset'],
    relatedTopics: ['motivation', 'leadership', 'work', 'resilience', 'dreams'],
  },
  happiness: {
    title: 'Finding Joy in Little Things',
    metaTitle: 'Quotes About Happiness & Finding Joy',
    description:
      'Discover quotes that celebrate happiness in its many forms. From simple pleasures to profound contentment.',
    keywords: ['happiness quotes', 'joy quotes', 'finding happiness', 'contentment quotes'],
    relatedTopics: ['gratitude', 'mindfulness', 'hope', 'love', 'family'],
  },
  friendship: {
    title: 'Bonds That Last a Lifetime',
    metaTitle: 'Best Friendship Quotes from Literature',
    description:
      'Celebrate the beauty of friendship with quotes about loyalty, connection, and the friends who shape our lives.',
    keywords: ['friendship quotes', 'best friend quotes', 'loyalty quotes', 'connection quotes'],
    relatedTopics: ['love', 'family', 'solitude', 'gratitude'],
  },
  courage: {
    title: 'Facing Fear & Finding Bravery',
    metaTitle: 'Quotes About Courage & Overcoming Fear',
    description:
      'Find strength in words about courage, bravery, and facing your fears. Quotes that inspire bold action.',
    keywords: ['courage quotes', 'bravery quotes', 'overcoming fear', 'brave quotes'],
    relatedTopics: ['resilience', 'hope', 'adventure', 'freedom', 'change'],
  },
  change: {
    title: 'Embracing Transformation',
    metaTitle: 'Quotes About Change, Growth & Transformation',
    description:
      'Navigate life transitions with quotes about change, growth, and becoming who you are meant to be.',
    keywords: ['change quotes', 'transformation quotes', 'growth mindset', 'life changes'],
    relatedTopics: ['resilience', 'hope', 'self-discovery', 'life', 'courage'],
  },
  hope: {
    title: 'Resilience & New Beginnings',
    metaTitle: 'Quotes About Hope & Starting Over',
    description:
      'Find light in darkness with quotes about hope, resilience, and the courage to begin again.',
    keywords: ['hope quotes', 'new beginnings', 'resilience quotes', 'optimism quotes'],
    relatedTopics: ['resilience', 'courage', 'change', 'faith'],
  },
  time: {
    title: 'The Art of Presence',
    metaTitle: 'Quotes About Time, Presence & Living Now',
    description:
      'Reflect on the nature of time with quotes about presence, memory, and making the most of every moment.',
    keywords: ['time quotes', 'living in the moment', 'presence quotes', 'mindful living'],
    relatedTopics: ['life', 'mindfulness', 'wisdom', 'gratitude'],
  },
  nature: {
    title: 'Awe of the Natural World',
    metaTitle: 'Best Nature Quotes from Literature',
    description:
      'Connect with the natural world through quotes about nature, wilderness, and the beauty that surrounds us.',
    keywords: ['nature quotes', 'outdoor quotes', 'wilderness quotes', 'nature inspiration'],
    relatedTopics: ['beauty', 'adventure', 'solitude', 'mindfulness'],
  },
  truth: {
    title: 'Seeking Authenticity',
    metaTitle: 'Quotes About Truth, Honesty & Authenticity',
    description:
      'Explore the power of truth with quotes about honesty, authenticity, and living with integrity.',
    keywords: ['truth quotes', 'honesty quotes', 'authenticity quotes', 'integrity quotes'],
    relatedTopics: ['wisdom', 'knowledge', 'stoicism'],
  },
  dreams: {
    title: 'Chasing What Matters',
    metaTitle: 'Quotes About Dreams, Goals & Aspiration',
    description:
      'Fuel your ambitions with quotes about dreams, vision, and the courage to pursue what matters most.',
    keywords: ['dream quotes', 'aspiration quotes', 'goals quotes', 'vision quotes'],
    relatedTopics: ['motivation', 'purpose', 'creativity', 'success'],
  },
  faith: {
    title: 'Inner Strength & Belief',
    metaTitle: 'Quotes About Faith, Belief & Spirituality',
    description:
      'Find grounding in quotes about faith, spirituality, and the inner strength that carries us through.',
    keywords: ['faith quotes', 'belief quotes', 'spirituality quotes', 'inner strength'],
    relatedTopics: ['hope', 'purpose', 'stoicism'],
  },

  // Personal Growth
  motivation: {
    title: 'Fuel for Your Fire',
    metaTitle: 'Motivational Quotes to Inspire Action',
    description:
      'Get motivated with powerful quotes that spark action. Words that push you forward when you need it most.',
    keywords: ['motivation quotes', 'inspirational quotes', 'action quotes', 'drive quotes'],
    relatedTopics: ['success', 'dreams', 'resilience', 'purpose'],
  },
  'self-discovery': {
    title: 'Self-Discovery Quotes for Finding Yourself',
    metaTitle: 'Quotes About Self-Discovery & Finding Yourself',
    description:
      'Embark on the journey of knowing yourself with quotes about identity, purpose, and personal growth.',
    editorialIntro:
      'Self-discovery rarely arrives as one clear answer. These passages gather questions of identity, purpose, change, and solitude—words to return to when you want to understand what matters next.',
    editorialSections: [
      {
        heading: 'Words for the journey of self-discovery',
        body: 'Finding yourself is usually less about a single breakthrough than noticing what you value, what you are changing, and what you want to carry forward. Read these self-discovery quotes slowly, then save the ones that give language to your own questions.',
      },
    ],
    keywords: [
      'self-discovery quotes',
      'finding yourself',
      'identity quotes',
      'personal growth quotes',
    ],
    relatedTopics: ['purpose', 'wisdom', 'mindfulness', 'change', 'solitude'],
  },
  resilience: {
    title: 'Rising After Every Fall',
    metaTitle: 'Quotes About Resilience & Perseverance',
    description:
      'Build inner strength with quotes about resilience, bouncing back, and the power of perseverance.',
    keywords: ['resilience quotes', 'perseverance quotes', 'bouncing back', 'strength quotes'],
    relatedTopics: ['courage', 'hope', 'success', 'change'],
  },
  mindfulness: {
    title: 'Being Present',
    metaTitle: 'Quotes About Mindfulness & Present Moment',
    description:
      'Cultivate awareness with quotes about mindfulness, meditation, and the art of being present.',
    keywords: ['mindfulness quotes', 'present moment', 'meditation quotes', 'awareness quotes'],
    relatedTopics: ['time', 'gratitude', 'solitude', 'happiness', 'self-discovery', 'nature'],
  },

  // Emotions & Relationships
  heartbreak: {
    title: 'Healing a Broken Heart',
    metaTitle: 'Quotes About Heartbreak, Loss & Healing',
    description:
      'Find solace in words about heartbreak and healing. Quotes that understand your pain and guide you forward.',
    keywords: ['heartbreak quotes', 'broken heart quotes', 'healing quotes', 'moving on quotes'],
    relatedTopics: ['love', 'solitude', 'hope'],
  },
  solitude: {
    title: 'The Beauty of Being Alone',
    metaTitle: 'Quotes About Solitude & Being Alone',
    description:
      'Embrace the power of solitude with quotes about being alone, introspection, and self-reflection.',
    keywords: ['solitude quotes', 'being alone quotes', 'introvert quotes', 'quiet quotes'],
    relatedTopics: ['mindfulness', 'self-discovery', 'nature', 'friendship', 'heartbreak'],
  },
  family: {
    title: 'Roots & Belonging',
    metaTitle: 'Quotes About Family, Home & Belonging',
    description:
      'Celebrate family bonds with quotes about home, belonging, and the people who shape who we are.',
    keywords: ['family quotes', 'home quotes', 'belonging quotes', 'parent quotes'],
    relatedTopics: ['love', 'friendship', 'gratitude', 'happiness'],
  },
  gratitude: {
    title: 'Appreciating What Is',
    metaTitle: 'Quotes About Gratitude & Thankfulness',
    description:
      'Cultivate appreciation with quotes about gratitude, thankfulness, and counting your blessings.',
    keywords: ['gratitude quotes', 'thankfulness quotes', 'appreciation quotes', 'blessing quotes'],
    relatedTopics: ['happiness', 'mindfulness', 'hope', 'family', 'friendship', 'time', 'beauty'],
  },

  // Philosophy
  stoicism: {
    title: 'Ancient Philosophy for Modern Life',
    metaTitle: 'Best Stoic Quotes from Marcus Aurelius & Seneca',
    description:
      'Apply timeless Stoic wisdom to modern challenges. Quotes from Marcus Aurelius, Seneca, and Epictetus.',
    keywords: ['stoic quotes', 'Marcus Aurelius quotes', 'Seneca quotes', 'stoicism philosophy'],
    relatedTopics: ['wisdom', 'truth', 'resilience', 'freedom', 'faith'],
  },
  freedom: {
    title: 'Liberty & Independence',
    metaTitle: 'Quotes About Freedom & Independence',
    description:
      'Celebrate the spirit of freedom with quotes about liberty, independence, and breaking free.',
    keywords: ['freedom quotes', 'liberty quotes', 'independence quotes', 'free spirit quotes'],
    relatedTopics: ['stoicism', 'courage', 'adventure', 'truth'],
  },
  purpose: {
    title: 'Finding Your Why',
    metaTitle: 'Quotes About Purpose & Meaning in Life',
    description:
      'Discover your calling with quotes about purpose, meaning, and living an intentional life.',
    keywords: ['purpose quotes', 'meaning of life', 'calling quotes', 'intentional living'],
    relatedTopics: ['self-discovery', 'dreams', 'motivation', 'life', 'faith', 'work'],
  },
  knowledge: {
    title: 'The Power of Learning',
    metaTitle: 'Quotes About Knowledge, Learning & Education',
    description:
      'Embrace lifelong learning with quotes about knowledge, education, and the joy of discovery.',
    keywords: ['knowledge quotes', 'learning quotes', 'education quotes', 'wisdom quotes'],
    relatedTopics: ['wisdom', 'truth', 'books', 'writing', 'creativity'],
  },

  // Creativity & Beauty
  creativity: {
    title: 'Unleashing Imagination',
    metaTitle: 'Quotes About Creativity & Imagination',
    description:
      'Spark your creative spirit with quotes about imagination, innovation, and artistic expression.',
    keywords: ['creativity quotes', 'imagination quotes', 'artistic quotes', 'innovation quotes'],
    relatedTopics: ['dreams', 'beauty', 'writing', 'knowledge'],
  },
  beauty: {
    title: 'Seeing Wonder Everywhere',
    metaTitle: 'Quotes About Beauty & Aesthetics',
    description:
      'Find beauty in unexpected places with quotes about aesthetics, wonder, and seeing the world differently.',
    keywords: ['beauty quotes', 'aesthetics quotes', 'wonder quotes', 'appreciation of beauty'],
    relatedTopics: ['nature', 'creativity', 'gratitude', 'dreams'],
  },
  books: {
    title: 'The Magic of Reading',
    metaTitle: 'Quotes About Books & Reading',
    description:
      'Celebrate the joy of reading with quotes about books, libraries, and the worlds within pages.',
    keywords: ['book quotes', 'reading quotes', 'library quotes', 'book lover quotes'],
    relatedTopics: ['knowledge', 'writing', 'wisdom'],
  },
  writing: {
    title: 'The Craft of Words',
    metaTitle: 'Quotes About Writing & The Writing Life',
    description:
      'Explore the art of writing with quotes from celebrated authors about craft, creativity, and the written word.',
    keywords: ['writing quotes', 'author quotes', 'craft of writing', 'writer quotes'],
    relatedTopics: ['books', 'creativity', 'knowledge'],
  },

  // Adventure & Action
  adventure: {
    title: 'Bold Journeys & Discovery',
    metaTitle: 'Quotes About Adventure & Exploration',
    description:
      'Fuel your wanderlust with quotes about adventure, travel, and the thrill of the unknown.',
    keywords: ['adventure quotes', 'travel quotes', 'exploration quotes', 'journey quotes'],
    relatedTopics: ['freedom', 'courage', 'nature', 'hope'],
  },
  work: {
    title: 'Dedication & Craft',
    metaTitle: 'Quotes About Work, Career & Dedication',
    description:
      'Find meaning in your work with quotes about dedication, craft, and professional excellence.',
    keywords: ['work quotes', 'career quotes', 'dedication quotes', 'work ethic quotes'],
    relatedTopics: ['success', 'leadership', 'purpose', 'resilience'],
  },
  leadership: {
    title: 'Guiding Others Forward',
    metaTitle: 'Quotes About Leadership & Influence',
    description:
      'Lead with wisdom using quotes about leadership, influence, and inspiring others to greatness.',
    keywords: ['leadership quotes', 'influence quotes', 'leader quotes', 'management quotes'],
    relatedTopics: ['success', 'work', 'wisdom', 'courage'],
  },
}

/**
 * Get all SEO content for a topic in a single call
 * Priority: database override > mapping config > fallback
 *
 * @param {Object} topic - Topic object from database
 * @returns {{ h1Title: string, metaTitle: string, description: string, editorialIntro?: string, editorialSections?: Array }}
 *   - h1Title: Display title for page H1 heading
 *   - metaTitle: Page title; the root metadata template adds the site suffix
 *   - description: Meta description for SEO
 */
export function getTopicSeoContent(topic) {
  const mapping = TOPIC_SEO_MAPPING[topic.slug]
  const count = topic.quote_count || 0

  // H1 title: database > mapping > fallback
  let h1Title
  if (topic.seo_title) {
    h1Title = topic.seo_title
  } else if (mapping?.title) {
    h1Title = mapping.title
  } else {
    h1Title = topic.name
  }

  // Meta title: database > mapping > tiered fallback with power words
  let metaTitle
  if (topic.seo_title) {
    metaTitle = topic.seo_title
  } else if (mapping?.metaTitle) {
    metaTitle = mapping.metaTitle
  } else if (count >= 100) {
    metaTitle = `${count}+ ${topic.name} Quotes (Curated Collection)`
  } else if (count >= 50) {
    metaTitle = `${count}+ Best ${topic.name} Quotes from Literature`
  } else if (count >= 20) {
    metaTitle = `Best ${topic.name} Quotes (Hand-Picked)`
  } else {
    metaTitle = `${topic.name} Quotes from Literature`
  }

  // Description: database > mapping > fallback
  let description
  if (topic.seo_description) {
    description = topic.seo_description
  } else if (mapping?.description) {
    description = mapping.description
  } else {
    description = `Discover ${count} inspiring ${topic.name.toLowerCase()} quotes from literature. Save your favorites and share wisdom about ${topic.name.toLowerCase()}.`
  }

  return {
    h1Title,
    metaTitle,
    description,
    editorialIntro: mapping?.editorialIntro,
    editorialSections: mapping?.editorialSections,
  }
}

// Legacy exports for backwards compatibility - deprecated, use getTopicSeoContent() instead
/** @deprecated Use getTopicSeoContent(topic).h1Title instead */
export function getTopicSeoTitle(topic) {
  return getTopicSeoContent(topic).h1Title
}

/** @deprecated Use getTopicSeoContent(topic).metaTitle instead */
export function getTopicMetaTitle(topic) {
  return getTopicSeoContent(topic).metaTitle
}

/** @deprecated Use getTopicSeoContent(topic).description instead */
export function getTopicSeoDescription(topic) {
  return getTopicSeoContent(topic).description
}

/**
 * Get keywords for a topic (for future use)
 * @param {Object} topic - Topic object from database
 * @returns {string[]} Array of keywords
 */
export function getTopicKeywords(topic) {
  const mapping = TOPIC_SEO_MAPPING[topic.slug]
  return mapping?.keywords || [`${topic.name.toLowerCase()} quotes`]
}

/**
 * Get related topic slugs for internal linking
 * @param {Object} topic - Topic object from database
 * @returns {string[]} Array of related topic slugs
 */
export function getRelatedTopics(topic) {
  if (!topic?.slug) {
    return []
  }
  const mapping = TOPIC_SEO_MAPPING[topic.slug]
  return mapping?.relatedTopics || []
}

/**
 * Development-time assertion to verify TOPIC_SEO_MAPPING keys match VALID_TOPICS
 * This catches silent mismatches when topics are added/removed
 */
if (process.env.NODE_ENV === 'development') {
  const mappingKeys = Object.keys(TOPIC_SEO_MAPPING).sort()
  const validTopics = [...VALID_TOPICS].sort()

  if (mappingKeys.length !== validTopics.length) {
    console.error(
      `[SEO Topic Mapping] Mismatch: TOPIC_SEO_MAPPING has ${mappingKeys.length} keys, VALID_TOPICS has ${validTopics.length} items`
    )
  }

  const missingInMapping = validTopics.filter((t) => !mappingKeys.includes(t))
  const extraInMapping = mappingKeys.filter((k) => !validTopics.includes(k))

  if (missingInMapping.length > 0) {
    console.error(`[SEO Topic Mapping] Missing in TOPIC_SEO_MAPPING: ${missingInMapping.join(', ')}`)
  }
  if (extraInMapping.length > 0) {
    console.error(`[SEO Topic Mapping] Extra in TOPIC_SEO_MAPPING: ${extraInMapping.join(', ')}`)
  }
}
