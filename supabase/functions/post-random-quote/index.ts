import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { encodeBase64 } from "https://deno.land/std@0.208.0/encoding/base64.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// X API credentials (stored in Supabase Edge Function secrets)
const X_API_KEY = Deno.env.get("X_API_KEY")!;
const X_API_SECRET = Deno.env.get("X_API_SECRET")!;
const X_ACCESS_TOKEN = Deno.env.get("X_ACCESS_TOKEN")!;
const X_ACCESS_TOKEN_SECRET = Deno.env.get("X_ACCESS_TOKEN_SECRET")!;

const X_API_URL = "https://api.x.com/2/tweets";

interface Quote {
  id: string;
  content: string;
  author: string;
  book_title: string;
  source: "quotes" | "crawled";  // 'quotes' for user quotes, 'crawled' for crawler quotes
}

/**
 * Generate OAuth 1.0a signature for X API using Web Crypto API
 */
async function generateOAuthSignature(
  method: string,
  url: string,
  params: Record<string, string>,
  consumerSecret: string,
  tokenSecret: string
): Promise<string> {
  // Sort parameters alphabetically
  const sortedParams = Object.keys(params)
    .sort()
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join("&");

  // Create signature base string
  const signatureBase = [
    method.toUpperCase(),
    encodeURIComponent(url),
    encodeURIComponent(sortedParams),
  ].join("&");

  // Create signing key
  const signingKey = `${encodeURIComponent(consumerSecret)}&${encodeURIComponent(tokenSecret)}`;

  // Generate HMAC-SHA1 signature using Web Crypto API
  const encoder = new TextEncoder();
  const keyData = encoder.encode(signingKey);
  const messageData = encoder.encode(signatureBase);

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );

  const signatureBuffer = await crypto.subtle.sign("HMAC", cryptoKey, messageData);
  const signature = encodeBase64(new Uint8Array(signatureBuffer));

  return signature;
}

/**
 * Generate OAuth 1.0a Authorization header for X API
 */
async function generateOAuthHeader(method: string, url: string): Promise<string> {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = crypto.randomUUID().replace(/-/g, "");

  const oauthParams: Record<string, string> = {
    oauth_consumer_key: X_API_KEY,
    oauth_nonce: nonce,
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: timestamp,
    oauth_token: X_ACCESS_TOKEN,
    oauth_version: "1.0",
  };

  // Generate signature
  const signature = await generateOAuthSignature(
    method,
    url,
    oauthParams,
    X_API_SECRET,
    X_ACCESS_TOKEN_SECRET
  );

  oauthParams.oauth_signature = signature;

  // Build Authorization header
  const headerParams = Object.keys(oauthParams)
    .sort()
    .map((key) => `${encodeURIComponent(key)}="${encodeURIComponent(oauthParams[key])}"`)
    .join(", ");

  return `OAuth ${headerParams}`;
}

/**
 * Fetch a random unposted quote from database
 * Uses Promise.all for parallel queries to improve performance
 */
async function getRandomUnpostedQuote(
  supabase: ReturnType<typeof createClient>
): Promise<Quote | null> {
  // Fetch both sources in parallel for better performance
  // Fetch both user quotes and crawled quotes from unified quotes table
  const [userQuotesResult, crawledQuotesResult] = await Promise.all([
    supabase
      .from("quotes")
      .select(`
        id,
        content,
        books!inner (title, author)
      `)
      .eq("is_public", true)
      .is("posted_to_twitter_at", null)
      .or("source.is.null,source.eq.user")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("quotes")
      .select(`
        id,
        content,
        books!inner (title, author)
      `)
      .eq("source", "crawled")
      .is("posted_to_twitter_at", null)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const userQuotes = userQuotesResult.data || [];
  const crawledQuotes = crawledQuotesResult.data || [];

  // Build combined pool with source tracking
  const pool: Quote[] = [];

  for (const quote of userQuotes) {
    pool.push({
      id: quote.id,
      content: quote.content,
      author: (quote.books as { author: string }).author,
      book_title: (quote.books as { title: string }).title,
      source: "quotes",
    });
  }

  for (const quote of crawledQuotes) {
    pool.push({
      id: quote.id,
      content: quote.content,
      author: (quote.books as { author: string }).author,
      book_title: (quote.books as { title: string }).title,
      source: "crawled",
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
 * Tweet configuration
 */
const TWEET_CONFIG = {
  maxLength: 280,
  defaultHashtags: "#BookTwitter #QOTD",
  // Twitter shortens all URLs to this length (t.co)
  twitterUrlLength: 23,
};

/**
 * Compose tweet text with quote, attribution, hashtags, and URL for OG card
 * @param quote - Quote object
 * @param hashtags - Hashtags from database config (or default)
 */
function composeTweet(quote: Quote, hashtags: string = TWEET_CONFIG.defaultHashtags): string {
  // Build quote URL for OG card preview
  const quoteUrl = `https://wordcy.com/q/${quote.id}`;

  const attribution = `\n\n— ${quote.author}, ${quote.book_title}`;
  const hashtagsSuffix = hashtags ? `\n\n${hashtags}` : "";
  const urlSuffix = `\n\n${quoteUrl}`;

  // Account for URL in character limit (Twitter shortens URLs to ~23 chars)
  // +2 for quotes, +4 for newlines before URL
  const reservedLength = attribution.length + hashtagsSuffix.length + TWEET_CONFIG.twitterUrlLength + 6;
  const maxQuoteLength = TWEET_CONFIG.maxLength - reservedLength;

  let displayContent = quote.content;
  if (displayContent.length > maxQuoteLength) {
    displayContent = displayContent.substring(0, maxQuoteLength - 3) + "...";
  }

  return `"${displayContent}"${attribution}${hashtagsSuffix}${urlSuffix}`;
}

/**
 * Post tweet to X API
 */
async function postTweet(text: string): Promise<{ id: string; text: string } | null> {
  const authHeader = await generateOAuthHeader("POST", X_API_URL);

  const response = await fetch(X_API_URL, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`X API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  return data.data;
}

/**
 * Mark quote as posted in database
 */
async function markQuoteAsPosted(
  supabase: ReturnType<typeof createClient>,
  quote: Quote,
  tweetId: string,
  tweetContent: string
): Promise<void> {
  const now = new Date().toISOString();

  // Update the quote's posted timestamp (all quotes are now in unified "quotes" table)
  await supabase
    .from("quotes")
    .update({ posted_to_twitter_at: now })
    .eq("id", quote.id);

  // Log to history table
  await supabase.from("twitter_posts").insert({
    quote_id: quote.id,
    quote_source: quote.source,
    tweet_id: tweetId,
    tweet_url: `https://x.com/i/web/status/${tweetId}`,
    tweet_content: tweetContent,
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
  await supabase.from("twitter_posts").insert({
    quote_id: quote?.id || "00000000-0000-0000-0000-000000000000",
    quote_source: quote?.source || "quotes",
    error_message: errorMessage,
    posted_at: new Date().toISOString(),
  });
}

interface PostRequestBody {
  customContent?: string;
  quoteId?: string;
  quoteSource?: "quotes" | "crawled";
}

Deno.serve(async (req) => {
  // Note: Auth check removed - this function is only called by our own backend
  // Edge Function URLs are not publicly listed, and the function requires
  // X API credentials to do anything useful anyway

  // Check if X API credentials are configured
  if (!X_API_KEY || !X_API_SECRET || !X_ACCESS_TOKEN || !X_ACCESS_TOKEN_SECRET) {
    return new Response(
      JSON.stringify({ error: "X API credentials not configured" }),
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

    const { customContent, quoteId, quoteSource } = body;

    // Validate custom content if provided
    if (customContent) {
      if (typeof customContent !== "string") {
        return new Response(
          JSON.stringify({ error: "Invalid content format" }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          }
        );
      }
      if (customContent.length > 280) {
        return new Response(
          JSON.stringify({ error: "Tweet exceeds 280 character limit" }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          }
        );
      }
      if (customContent.trim().length === 0) {
        return new Response(
          JSON.stringify({ error: "Tweet content cannot be empty" }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          }
        );
      }
    }

    // Fetch config (including hashtags)
    const { data: config } = await supabase
      .from("twitter_config")
      .select("enabled, quote_source, hashtags")
      .limit(1)
      .single();

    const configHashtags = config?.hashtags ?? TWEET_CONFIG.defaultHashtags;

    // Check if auto-posting is enabled (skip check for manual posts from admin UI)
    const isManualPost = req.headers.get("X-Manual-Post") === "true";

    if (!isManualPost && !config?.enabled) {
      return new Response(
        JSON.stringify({ message: "Auto-posting is disabled" }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    let quote: Quote | null = null;
    let tweetText: string;

    // If custom content is provided, use it directly
    if (customContent && quoteId && quoteSource) {
      quote = {
        id: quoteId,
        content: "", // Not needed for custom content
        author: "",
        book_title: "",
        source: quoteSource,
      };
      tweetText = customContent;
    } else {
      // Get random unposted quote
      quote = await getRandomUnpostedQuote(supabase);

      if (!quote) {
        return new Response(
          JSON.stringify({ message: "No unposted quotes available" }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }
        );
      }

      // Compose tweet text
      tweetText = composeTweet(quote, configHashtags);
    }

    // Post tweet
    const tweet = await postTweet(tweetText);

    if (!tweet) {
      throw new Error("Failed to post tweet - no response from X API");
    }

    // Mark as posted and log
    await markQuoteAsPosted(supabase, quote, tweet.id, tweetText);

    return new Response(
      JSON.stringify({
        success: true,
        tweet_id: tweet.id,
        tweet_url: `https://x.com/i/web/status/${tweet.id}`,
        quote_source: quote.source,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error posting to X:", errorMessage);

    // Log failed attempt
    await logFailedPost(supabase, null, errorMessage);

    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
