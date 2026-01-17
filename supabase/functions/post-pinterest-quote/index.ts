import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Pinterest API credentials (stored in Supabase Edge Function secrets)
const PINTEREST_CLIENT_ID = Deno.env.get("PINTEREST_CLIENT_ID")!;
const PINTEREST_CLIENT_SECRET = Deno.env.get("PINTEREST_CLIENT_SECRET")!;

const PINTEREST_API_URL = "https://api.pinterest.com/v5";
const APP_BASE_URL = "https://wordcy.com";

interface Quote {
  id: string;
  content: string;
  author: string;
  book_title: string;
  book_id: string;
  source: "quotes" | "crawled";
}

interface PinterestTokens {
  access_token: string;
  refresh_token: string;
  expires_at: string;
}

/**
 * Pin configuration
 */
const PIN_CONFIG = {
  maxTitleLength: 100,
  maxDescriptionLength: 800,
  defaultHashtags: "#BookQuotes #Reading #Literature",
};

/**
 * Check if token is expired or expiring soon (within 1 hour)
 */
function isTokenExpiring(expiresAt: string): boolean {
  const expiryDate = new Date(expiresAt);
  const bufferMs = 60 * 60 * 1000; // 1 hour
  return expiryDate.getTime() < Date.now() + bufferMs;
}

/**
 * Refresh Pinterest access token
 */
async function refreshAccessToken(
  refreshToken: string
): Promise<{ access_token: string; refresh_token: string; expires_in: number }> {
  const response = await fetch(`${PINTEREST_API_URL}/oauth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization:
        "Basic " +
        btoa(`${PINTEREST_CLIENT_ID}:${PINTEREST_CLIENT_SECRET}`),
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      continuous_refresh: "true",
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Token refresh failed: ${error}`);
  }

  return response.json();
}

/**
 * Get valid Pinterest access token, refreshing if necessary
 */
async function getValidAccessToken(
  supabase: ReturnType<typeof createClient>
): Promise<string> {
  const { data: tokens, error } = await supabase
    .from("pinterest_tokens")
    .select("*")
    .limit(1)
    .single();

  if (error || !tokens) {
    throw new Error("Pinterest not connected - no tokens found");
  }

  // Check if token needs refresh
  if (isTokenExpiring(tokens.expires_at)) {
    console.log("Pinterest token expiring, refreshing...");

    const refreshed = await refreshAccessToken(tokens.refresh_token);

    // Update stored tokens
    const expiresAt = new Date(Date.now() + refreshed.expires_in * 1000);
    await supabase
      .from("pinterest_tokens")
      .update({
        access_token: refreshed.access_token,
        refresh_token: refreshed.refresh_token,
        expires_at: expiresAt.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", tokens.id);

    return refreshed.access_token;
  }

  return tokens.access_token;
}

/**
 * Get the book_id of the last successfully posted quote
 * Used to prevent consecutive posts from the same book
 */
async function getLastPostedBookId(
  supabase: ReturnType<typeof createClient>
): Promise<string | null> {
  const { data: lastPost } = await supabase
    .from("pinterest_posts")
    .select("book_id")
    .not("pin_id", "is", null) // Only successful posts
    .order("posted_at", { ascending: false })
    .limit(1)
    .single();

  return lastPost?.book_id || null;
}

/**
 * Helper to transform raw quote data into Quote objects
 * DRY: Avoids repeated type casting and object construction
 *
 * NOTE: This logic is duplicated from supabase/functions/post-random-quote/index.ts
 * Edge Functions cannot easily share code. Keep both implementations in sync.
 */
function transformQuoteData(
  // deno-lint-ignore no-explicit-any
  rawQuotes: any[],
  sourceType: "quotes" | "crawled"
): Quote[] {
  return rawQuotes.map((quote) => ({
    id: quote.id,
    content: quote.content,
    book_id: quote.book_id,
    author: (quote.books as { author: string }).author,
    book_title: (quote.books as { title: string }).title,
    source: sourceType,
  }));
}

/**
 * Fetch a random unposted quote from database
 * - Excludes quotes from the last posted book to prevent consecutive same-book posts
 * - Uses a larger pool (500 quotes) for better randomness
 * - Falls back to any book if no other options available
 * - Respects quoteSource config setting
 *
 * NOTE: This logic is duplicated from supabase/functions/post-random-quote/index.ts
 * Edge Functions cannot easily share code. Keep both implementations in sync.
 */
async function getRandomUnpostedQuote(
  supabase: ReturnType<typeof createClient>,
  quoteSource: string = "both"
): Promise<Quote | null> {
  // Get the last posted book to exclude it
  const lastBookId = await getLastPostedBookId(supabase);

  // Build query for a specific source type
  const buildQuery = (source: "user" | "crawled", excludeBookId: string | null) => {
    let query = supabase
      .from("quotes")
      .select(`id, content, book_id, source, books!inner (title, author)`)
      .eq("is_public", true)
      .is("posted_to_pinterest_at", null);

    if (source === "user") {
      query = query.or("source.is.null,source.eq.user");
    } else {
      query = query.eq("source", "crawled");
    }

    // Exclude last posted book to prevent consecutive same-book posts
    if (excludeBookId) {
      query = query.neq("book_id", excludeBookId);
    }

    return query.limit(250);
  };

  // Build queries based on quote source preference (respects config.quote_source)
  const queries: Array<{ query: ReturnType<typeof buildQuery>; sourceType: "quotes" | "crawled" }> = [];

  if (quoteSource === "both" || quoteSource === "quotes") {
    queries.push({ query: buildQuery("user", lastBookId), sourceType: "quotes" });
  }

  if (quoteSource === "both" || quoteSource === "crawled") {
    queries.push({ query: buildQuery("crawled", lastBookId), sourceType: "crawled" });
  }

  const results = await Promise.all(queries.map((q) => q.query));

  // Build combined pool with source tracking
  const pool: Quote[] = [];
  results.forEach((result, index) => {
    const quotes = result.data || [];
    pool.push(...transformQuoteData(quotes, queries[index].sourceType));
  });

  // If pool is empty (all unposted quotes are from the last book), fallback to allow any book
  if (pool.length === 0 && lastBookId) {
    console.log("No quotes available excluding last book, falling back to any book");

    const fallbackQueries: Array<{ query: ReturnType<typeof buildQuery>; sourceType: "quotes" | "crawled" }> = [];

    if (quoteSource === "both" || quoteSource === "quotes") {
      fallbackQueries.push({ query: buildQuery("user", null), sourceType: "quotes" });
    }

    if (quoteSource === "both" || quoteSource === "crawled") {
      fallbackQueries.push({ query: buildQuery("crawled", null), sourceType: "crawled" });
    }

    const fallbackResults = await Promise.all(fallbackQueries.map((q) => q.query));
    fallbackResults.forEach((result, index) => {
      const quotes = result.data || [];
      pool.push(...transformQuoteData(quotes, fallbackQueries[index].sourceType));
    });
  }

  if (pool.length === 0) {
    return null;
  }

  // Pick random from combined pool
  const randomIndex = Math.floor(Math.random() * pool.length);
  return pool[randomIndex];
}

/**
 * Compose pin title
 *
 * NOTE: This logic is duplicated from lib/pinterest-utils.js for use in Edge Function.
 * Edge Functions cannot easily share code with Next.js. Keep both implementations in sync.
 */
function composePinTitle(quote: Quote): string {
  const content = quote.content;

  if (content.length <= PIN_CONFIG.maxTitleLength - 2) {
    return `"${content}"`;
  }

  const maxLength = PIN_CONFIG.maxTitleLength - 5;
  return `"${content.substring(0, maxLength)}..."`;
}

/**
 * Compose pin description
 *
 * NOTE: This logic is duplicated from lib/pinterest-utils.js for use in Edge Function.
 * Edge Functions cannot easily share code with Next.js. Keep both implementations in sync.
 */
function composePinDescription(
  quote: Quote,
  hashtags: string = PIN_CONFIG.defaultHashtags
): string {
  const parts = [
    `"${quote.content}"`,
    "",
    `— ${quote.author}, ${quote.book_title}`,
    "",
    hashtags,
    "",
    `Save this quote and discover more literary inspiration at ${APP_BASE_URL}`,
  ];

  const description = parts.join("\n");

  // Truncate if too long
  if (description.length > PIN_CONFIG.maxDescriptionLength) {
    const overhead = description.length - quote.content.length;
    const maxContentLength = PIN_CONFIG.maxDescriptionLength - overhead - 3;
    const truncatedContent = quote.content.substring(0, maxContentLength) + "...";

    return [
      `"${truncatedContent}"`,
      "",
      `— ${quote.author}, ${quote.book_title}`,
      "",
      hashtags,
      "",
      `Save this quote and discover more literary inspiration at ${APP_BASE_URL}`,
    ].join("\n");
  }

  return description;
}

/**
 * Post pin to Pinterest API
 */
async function postPin(
  accessToken: string,
  boardId: string,
  quote: Quote,
  title: string,
  description: string,
  template: string = "editorial",
  shape: string = "portrait",
  font: string = "Merriweather"
): Promise<{ id: string }> {
  // Use URLSearchParams to properly encode parameters (handles spaces in font names)
  const params = new URLSearchParams({ id: quote.id, template, shape, font });
  const imageUrl = `${APP_BASE_URL}/api/og/pinterest?${params.toString()}`;
  const linkUrl = `${APP_BASE_URL}/q/${quote.id}`;

  const pinPayload = {
    board_id: boardId,
    title,
    description,
    link: linkUrl,
    alt_text: `Quote from "${quote.book_title}" by ${quote.author}`,
    media_source: {
      source_type: "image_url",
      url: imageUrl,
    },
  };

  const response = await fetch(`${PINTEREST_API_URL}/pins`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(pinPayload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Pinterest API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  return { id: data.id };
}

/**
 * Mark quote as posted in database
 */
async function markQuoteAsPosted(
  supabase: ReturnType<typeof createClient>,
  quote: Quote,
  pinId: string,
  title: string,
  description: string,
  imageUrl: string
): Promise<void> {
  const now = new Date().toISOString();

  // Update the quote's posted timestamp
  await supabase
    .from("quotes")
    .update({ posted_to_pinterest_at: now })
    .eq("id", quote.id);

  // Log to history table (including book_id for same-book prevention)
  await supabase.from("pinterest_posts").insert({
    quote_id: quote.id,
    book_id: quote.book_id,
    quote_source: quote.source,
    pin_id: pinId,
    pin_url: `https://www.pinterest.com/pin/${pinId}/`,
    image_url: imageUrl,
    pin_title: title,
    pin_description: description,
    posted_at: now,
  });
}

/**
 * Log failed post attempt
 */
async function logFailedPost(
  supabase: ReturnType<typeof createClient>,
  quote: Quote | null,
  errorMessage: string
): Promise<void> {
  await supabase.from("pinterest_posts").insert({
    quote_id: quote?.id || "00000000-0000-0000-0000-000000000000",
    quote_source: quote?.source || "quotes",
    error_message: errorMessage,
    posted_at: new Date().toISOString(),
  });
}

interface PostRequestBody {
  customTitle?: string;
  customDescription?: string;
  quoteId?: string;
  quoteSource?: "quotes" | "crawled";
}

Deno.serve(async (req) => {
  // Check if Pinterest API credentials are configured
  if (!PINTEREST_CLIENT_ID || !PINTEREST_CLIENT_SECRET) {
    return new Response(
      JSON.stringify({ error: "Pinterest API credentials not configured" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  try {
    // Parse request body for custom content
    let body: PostRequestBody = {};
    try {
      body = await req.json();
    } catch {
      // No body or invalid JSON, use defaults
    }

    const { customTitle, customDescription, quoteId, quoteSource } = body;

    // Fetch config
    const { data: config } = await supabase
      .from("pinterest_config")
      .select("enabled, quote_source, board_id, default_hashtags, image_template, image_shape, image_font")
      .limit(1)
      .single();

    if (!config?.board_id) {
      return new Response(
        JSON.stringify({ error: "Pinterest board not configured" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const configHashtags = config?.default_hashtags ?? PIN_CONFIG.defaultHashtags;

    // Check if auto-posting is enabled (skip check for manual posts)
    const isManualPost = req.headers.get("X-Manual-Post") === "true";

    if (!isManualPost && !config?.enabled) {
      return new Response(
        JSON.stringify({ message: "Pinterest auto-posting is disabled" }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    // Get valid access token (refreshes if needed)
    let accessToken: string;
    try {
      accessToken = await getValidAccessToken(supabase);
    } catch (tokenError) {
      const errorMessage = tokenError instanceof Error ? tokenError.message : "Token error";
      return new Response(
        JSON.stringify({ error: errorMessage }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    let quote: Quote | null = null;
    let title: string;
    let description: string;

    // If custom content is provided with quote info, use it
    if (quoteId && quoteSource) {
      // Fetch the quote for metadata (including book_id for tracking)
      const { data: quoteData } = await supabase
        .from("quotes")
        .select("id, content, book_id, books!inner(title, author)")
        .eq("id", quoteId)
        .single();

      if (quoteData) {
        quote = {
          id: quoteData.id,
          content: quoteData.content,
          book_id: quoteData.book_id,
          author: (quoteData.books as { author: string }).author,
          book_title: (quoteData.books as { title: string }).title,
          source: quoteSource,
        };
        title = customTitle || composePinTitle(quote);
        description = customDescription || composePinDescription(quote, configHashtags);
      } else {
        return new Response(
          JSON.stringify({ error: "Quote not found" }),
          {
            status: 404,
            headers: { "Content-Type": "application/json" },
          }
        );
      }
    } else {
      // Get random unposted quote
      quote = await getRandomUnpostedQuote(supabase, config?.quote_source || "both");

      if (!quote) {
        return new Response(
          JSON.stringify({ message: "No unposted quotes available" }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }
        );
      }

      title = composePinTitle(quote);
      description = composePinDescription(quote, configHashtags);
    }

    // Post pin
    const template = config.image_template || "editorial";
    const shape = config.image_shape || "portrait";
    const font = config.image_font || "Merriweather";
    const pin = await postPin(
      accessToken,
      config.board_id,
      quote,
      title,
      description,
      template,
      shape,
      font
    );

    // Mark as posted and log
    const logParams = new URLSearchParams({ id: quote.id, template, shape, font });
    const imageUrl = `${APP_BASE_URL}/api/og/pinterest?${logParams.toString()}`;
    await markQuoteAsPosted(supabase, quote, pin.id, title, description, imageUrl);

    return new Response(
      JSON.stringify({
        success: true,
        pin_id: pin.id,
        pin_url: `https://www.pinterest.com/pin/${pin.id}/`,
        quote_source: quote.source,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error posting to Pinterest:", errorMessage);

    // Log failed attempt
    await logFailedPost(supabase, null, errorMessage);

    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
