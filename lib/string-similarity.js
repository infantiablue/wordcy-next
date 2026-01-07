/**
 * String similarity utilities for book duplicate detection
 */

/**
 * Normalize text for comparison
 * Removes punctuation, collapses whitespace, lowercases
 * Shared utility used by both book and quote normalization
 * @param {string} text - Text to normalize
 * @returns {string} - Normalized text
 */
export function normalizeText(text) {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '') // Remove punctuation
    .replace(/\s+/g, ' ')    // Collapse whitespace
    .trim();
}

/**
 * Calculate Levenshtein distance between two strings
 * Uses space-optimized two-row approach: O(min(m,n)) space instead of O(m*n)
 * @param {string} a - First string
 * @param {string} b - Second string
 * @returns {number} - Edit distance between strings
 */
export function levenshtein(a, b) {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  // Ensure a is shorter for memory optimization
  if (a.length > b.length) {
    [a, b] = [b, a];
  }

  // Use two rows instead of full matrix
  let prev = Array(a.length + 1).fill(0).map((_, i) => i);
  let curr = Array(a.length + 1);

  for (let i = 1; i <= b.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        curr[j] = prev[j - 1];
      } else {
        curr[j] = 1 + Math.min(
          prev[j - 1], // substitution
          prev[j],     // deletion
          curr[j - 1]  // insertion
        );
      }
    }
    [prev, curr] = [curr, prev];
  }

  return prev[a.length];
}

/**
 * Normalize a title for comparison
 * Removes punctuation, extra spaces, and converts to lowercase
 * @param {string} title - Book title
 * @returns {string} - Normalized title
 */
export function normalizeTitle(title) {
  return normalizeText(title);
}

/**
 * Normalize an author name for comparison
 * Handles variations like "J.R.R. Tolkien" vs "JRR Tolkien"
 * @param {string} author - Author name
 * @returns {string} - Normalized author name
 */
export function normalizeAuthor(author) {
  if (!author) return '';
  return author
    .toLowerCase()
    .replace(/\./g, '')      // Remove periods (J.R.R. -> JRR)
    .replace(/[^\w\s]/g, '') // Remove other punctuation
    .replace(/\s+/g, ' ')    // Collapse whitespace
    .trim();
}

/**
 * Calculate similarity score between two strings (0-1)
 * @param {string} a - First string
 * @param {string} b - Second string
 * @returns {number} - Similarity score (1 = identical, 0 = completely different)
 */
export function stringSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;

  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;

  const distance = levenshtein(a, b);
  return 1 - distance / maxLen;
}

/**
 * Check if one title contains another (for subtitle detection)
 * e.g., "Deep Work" is contained in "Deep Work: Rules for Focused Success"
 * @param {string} title1 - First title (normalized)
 * @param {string} title2 - Second title (normalized)
 * @returns {boolean} - True if one contains the other
 */
export function titlesOverlap(title1, title2) {
  if (!title1 || !title2) return false;
  const shorter = title1.length < title2.length ? title1 : title2;
  const longer = title1.length < title2.length ? title2 : title1;
  return longer.includes(shorter) && shorter.length >= 3;
}

/**
 * Calculate similarity score between two books for personal collection deduplication.
 *
 * USE THIS FUNCTION FOR:
 * - Finding duplicate books in a user's personal collection
 * - Quote duplicate detection (categorizing matches by book)
 * - User-facing deduplication UI
 *
 * USES LENIENT MATCHING:
 * - Author threshold: 0.7 (allows partial author name matches)
 * - Compares full normalized author strings
 * - Title weight: 80%, Author weight: 20%
 *
 * For stricter edition-aware matching (crawler/database integrity),
 * use calculateEditionSimilarity() from lib/book-similarity.js instead.
 *
 * @param {Object} book1 - First book { title, author, quoteCount }
 * @param {Object} book2 - Second book { title, author, quoteCount }
 * @returns {number} - Similarity score (0-1)
 */
export function bookSimilarity(book1, book2) {
  const normTitle1 = normalizeTitle(book1.title);
  const normTitle2 = normalizeTitle(book2.title);
  const normAuthor1 = normalizeAuthor(book1.author);
  const normAuthor2 = normalizeAuthor(book2.author);

  // Authors must be similar for books to be considered duplicates
  const authorSimilarity = stringSimilarity(normAuthor1, normAuthor2);
  if (authorSimilarity < 0.7) {
    return 0;
  }

  // Check title similarity
  const titleSimilarity = stringSimilarity(normTitle1, normTitle2);

  // Check if one title contains the other (e.g., "Deep Work" vs "Deep Work: Rules...")
  const hasOverlap = titlesOverlap(normTitle1, normTitle2);

  // If titles overlap significantly, boost similarity
  if (hasOverlap) {
    return Math.max(titleSimilarity, 0.85);
  }

  // Combine author and title similarity
  // Weight title more heavily since same author can have many books
  return titleSimilarity * 0.8 + authorSimilarity * 0.2;
}

/**
 * Find duplicate groups from a list of books
 * @param {Array} books - Array of books { id, title, author, quoteCount }
 * @param {number} threshold - Similarity threshold (default 0.7)
 * @returns {Array} - Array of duplicate groups [{ books: [...], recommended: bookId }]
 */
export function findDuplicateGroups(books, threshold = 0.7) {
  if (!books || books.length < 2) return [];

  const groups = [];
  const processed = new Set();

  for (let i = 0; i < books.length; i++) {
    if (processed.has(books[i].id)) continue;

    const group = [books[i]];
    processed.add(books[i].id);

    for (let j = i + 1; j < books.length; j++) {
      if (processed.has(books[j].id)) continue;

      const similarity = bookSimilarity(books[i], books[j]);
      if (similarity >= threshold) {
        group.push(books[j]);
        processed.add(books[j].id);
      }
    }

    if (group.length > 1) {
      // Recommend the book with the most quotes
      const recommended = group.reduce((best, book) =>
        (book.quoteCount || 0) > (best.quoteCount || 0) ? book : best
      );

      groups.push({
        books: group,
        recommended: recommended.id,
        similarity: group.length === 2
          ? bookSimilarity(group[0], group[1])
          : null
      });
    }
  }

  return groups;
}
