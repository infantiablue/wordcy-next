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
 * Fetch a random unposted quote from database
 *
 * NOTE: This logic is duplicated from supabase/functions/post-random-quote/index.ts
 * Edge Functions cannot easily share code. Keep both implementations in sync.
 */
async function getRandomUnpostedQuote(
  supabase: ReturnType<typeof createClient>,
  quoteSource: string = "both"
): Promise<Quote | null> {
  // Build queries based on quote source preference
  const queries = [];

  if (quoteSource === "both" || quoteSource === "quotes") {
    queries.push(
      supabase
        .from("quotes")
        .select(`id, content, books!inner (title, author)`)
        .eq("is_public", true)
        .is("posted_to_pinterest_at", null)
        .or("source.is.null,source.eq.user")
        .order("created_at", { ascending: false })
        .limit(100)
    );
  }

  if (quoteSource === "both" || quoteSource === "crawled") {
    queries.push(
      supabase
        .from("quotes")
        .select(`id, content, books!inner (title, author)`)
        .eq("source", "crawled")
        .is("posted_to_pinterest_at", null)
        .order("created_at", { ascending: false })
        .limit(100)
    );
  }

  const results = await Promise.all(queries);

  // Build combined pool
  const pool: Quote[] = [];

  for (const result of results) {
    const quotes = result.data || [];
    for (const quote of quotes) {
      pool.push({
        id: quote.id,
        content: quote.content,
        author: (quote.books as { author: string }).author,
        book_title: (quote.books as { title: string }).title,
        source: quote.source === "crawled" ? "crawled" : "quotes",
      });
    }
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

  // Log to history table
  await supabase.from("pinterest_posts").insert({
    quote_id: quote.id,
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
      // Fetch the quote for metadata
      const { data: quoteData } = await supabase
        .from("quotes")
        .select("id, content, books!inner(title, author)")
        .eq("id", quoteId)
        .single();

      if (quoteData) {
        quote = {
          id: quoteData.id,
          content: quoteData.content,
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
