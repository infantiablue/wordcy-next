/**
 * Topic and emotion constants for quote categorization
 * Used by AI categorization and topic pages
 */

// Valid topics for quote categorization (must match database seeds)
export const VALID_TOPICS = [
  'love',
  'life',
  'wisdom',
  'success',
  'happiness',
  'friendship',
  'courage',
  'change',
  'hope',
  'time',
  'nature',
  'truth',
  'dreams',
  'faith',
  'motivation',
  'self-discovery',
  'resilience',
  'mindfulness',
  'heartbreak',
  'solitude',
  'family',
  'gratitude',
  'stoicism',
  'freedom',
  'purpose',
  'knowledge',
  'creativity',
  'beauty',
  'books',
  'writing',
  'adventure',
  'work',
  'leadership',
]

// Valid emotions for quote categorization
export const VALID_EMOTIONS = [
  'joy',
  'sorrow',
  'romance',
  'fury',
  'fear',
  'wonder',
  'nostalgia',
  'melancholy',
  'hope',
  'empowerment',
  'inspiration',
  'contemplation',
  'serenity',
  'humor',
  'isolation',
]

// Topic display names (slug -> display name)
export const TOPIC_DISPLAY_NAMES = {
  'love': 'Love',
  'life': 'Life',
  'wisdom': 'Wisdom',
  'success': 'Success',
  'happiness': 'Happiness',
  'friendship': 'Friendship',
  'courage': 'Courage',
  'change': 'Change',
  'hope': 'Hope',
  'time': 'Time',
  'nature': 'Nature',
  'truth': 'Truth',
  'dreams': 'Dreams',
  'faith': 'Faith',
  'motivation': 'Motivation',
  'self-discovery': 'Self-Discovery',
  'resilience': 'Resilience',
  'mindfulness': 'Mindfulness',
  'heartbreak': 'Heartbreak',
  'solitude': 'Solitude',
  'family': 'Family',
  'gratitude': 'Gratitude',
  'stoicism': 'Stoicism',
  'freedom': 'Freedom',
  'purpose': 'Purpose',
  'knowledge': 'Knowledge',
  'creativity': 'Creativity',
  'beauty': 'Beauty',
  'books': 'Books',
  'writing': 'Writing',
  'adventure': 'Adventure',
  'work': 'Work',
  'leadership': 'Leadership',
}

// Emotion display names (slug -> display name)
export const EMOTION_DISPLAY_NAMES = {
  'joy': 'Joy',
  'sorrow': 'Sorrow',
  'romance': 'Romance',
  'fury': 'Fury',
  'fear': 'Fear',
  'wonder': 'Wonder',
  'nostalgia': 'Nostalgia',
  'melancholy': 'Melancholy',
  'hope': 'Hope',
  'empowerment': 'Empowerment',
  'inspiration': 'Inspiration',
  'contemplation': 'Contemplation',
  'serenity': 'Serenity',
  'humor': 'Humor',
  'isolation': 'Isolation',
}

/**
 * Get display name for a topic slug
 * @param {string} slug - Topic slug
 * @returns {string} Display name or capitalized slug
 */
export function getTopicDisplayName(slug) {
  return TOPIC_DISPLAY_NAMES[slug] || slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ')
}

/**
 * Get display name for an emotion slug
 * @param {string} slug - Emotion slug
 * @returns {string} Display name or capitalized slug
 */
export function getEmotionDisplayName(slug) {
  return EMOTION_DISPLAY_NAMES[slug] || slug.charAt(0).toUpperCase() + slug.slice(1)
}

/**
 * Validate topic slugs
 * @param {string[]} topics - Array of topic slugs
 * @returns {string[]} Only valid topics
 */
export function validateTopics(topics) {
  if (!Array.isArray(topics)) return []
  return topics.filter(t => VALID_TOPICS.includes(t))
}

/**
 * Validate emotion slugs
 * @param {string[]} emotions - Array of emotion slugs
 * @returns {string[]} Only valid emotions
 */
export function validateEmotions(emotions) {
  if (!Array.isArray(emotions)) return []
  return emotions.filter(e => VALID_EMOTIONS.includes(e))
}

/**
 * Topic categories for display grouping on topics index page
 * Organizes topics into thematic categories for better UX
 */
export const TOPIC_CATEGORIES = {
  'Core Themes': ['love', 'life', 'wisdom', 'success', 'happiness', 'friendship', 'courage', 'change', 'hope', 'time', 'nature', 'truth', 'dreams', 'faith'],
  'Personal Growth': ['motivation', 'self-discovery', 'resilience', 'mindfulness'],
  'Emotions & Relationships': ['heartbreak', 'solitude', 'family', 'gratitude'],
  'Philosophy': ['stoicism', 'freedom', 'purpose', 'knowledge'],
  'Creativity & Beauty': ['creativity', 'beauty', 'books', 'writing'],
  'Adventure & Action': ['adventure', 'work', 'leadership'],
}
