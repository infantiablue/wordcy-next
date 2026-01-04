import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';

// Helper to fetch a random quote using count + random offset (efficient)
async function fetchRandomQuote(client, table, selectFields, filters = {}) {
	// Get count first
	let countQuery = client.from(table).select('*', { count: 'exact', head: true });
	for (const [key, value] of Object.entries(filters)) {
		countQuery = countQuery.eq(key, value);
	}
	const { count, error: countError } = await countQuery;

	if (countError || !count || count === 0) return null;

	// Fetch one random quote using offset
	const randomOffset = Math.floor(Math.random() * count);
	let dataQuery = client.from(table).select(selectFields);
	for (const [key, value] of Object.entries(filters)) {
		dataQuery = dataQuery.eq(key, value);
	}
	const { data, error } = await dataQuery.range(randomOffset, randomOffset);

	if (error || !data || data.length === 0) return null;
	return data[0];
}

export async function GET(request) {
	const { searchParams } = new URL(request.url);
	const source = searchParams.get('source') || 'all';

	try {
		// For personal quotes, we need to check auth
		let personalQuote = null;
		let exploreQuote = null;

		if (source === 'personal' || source === 'all') {
			const supabase = await createClient();
			const { data: { user } } = await supabase.auth.getUser();

			if (user) {
				// Fetch random personal quote with book info
				const quote = await fetchRandomQuote(
					supabase,
					'quotes',
					`id, content, page_number, books (title, author, cover_url)`,
					{ user_id: user.id }
				);

				if (quote) {
					personalQuote = {
						id: quote.id,
						content: quote.content,
						author: quote.books?.author || 'Unknown',
						book_title: quote.books?.title || 'Unknown',
						cover_url: quote.books?.cover_url,
						page_number: quote.page_number,
						source: 'personal'
					};
				}
			}
		}

		if (source === 'explore' || source === 'all') {
			// Fetch random crawled quote from unified quotes table
			const serviceClient = createServiceClient();

			const quote = await fetchRandomQuote(
				serviceClient,
				'quotes',
				'id, content, page_number, books!inner(title, author, cover_url)',
				{ source: 'crawled' }
			);

			if (quote) {
				exploreQuote = {
					id: quote.id,
					content: quote.content,
					author: quote.books?.author || 'Unknown',
					book_title: quote.books?.title || 'Unknown',
					cover_url: quote.books?.cover_url,
					page_number: quote.page_number,
					source: 'explore'
				};
			}
		}

		// Determine which quote to return
		let result = null;

		if (source === 'personal') {
			result = personalQuote;
		} else if (source === 'explore') {
			result = exploreQuote;
		} else {
			// source === 'all' - randomly pick from available quotes
			const available = [personalQuote, exploreQuote].filter(Boolean);
			if (available.length > 0) {
				result = available[Math.floor(Math.random() * available.length)];
			}
		}

		if (!result) {
			return Response.json(
				{ error: 'No quotes available', message: source === 'personal' ? 'Save some quotes first!' : 'No quotes found' },
				{ status: 404 }
			);
		}

		return Response.json(result);
	} catch (error) {
		console.error('Error fetching random quote:', error);
		return Response.json(
			{ error: 'Failed to fetch quote' },
			{ status: 500 }
		);
	}
}
