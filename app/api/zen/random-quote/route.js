import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';

export async function GET(request) {
	const { searchParams } = new URL(request.url);
	const source = searchParams.get('source') || 'all';

	try {
		const serviceClient = createServiceClient();
		let userId = null;

		// Get user ID if needed for personal quotes
		if (source === 'personal' || source === 'all') {
			const supabase = await createClient();
			const { data: { user } } = await supabase.auth.getUser();
			userId = user?.id || null;
		}

		// Use PostgreSQL RPC for true random selection
		const { data, error } = await serviceClient.rpc('get_random_zen_quote', {
			p_source: source,
			p_user_id: userId
		}).single();

		if (error) {
			console.error('RPC error:', error);
			// Check if it's just no rows returned
			if (error.code === 'PGRST116') {
				return Response.json(
					{ error: 'No quotes available', message: source === 'personal' ? 'Save some quotes first!' : 'No quotes found' },
					{ status: 404 }
				);
			}
			throw error;
		}

		if (!data) {
			return Response.json(
				{ error: 'No quotes available', message: source === 'personal' ? 'Save some quotes first!' : 'No quotes found' },
				{ status: 404 }
			);
		}

		// Transform RPC result to match expected format
		const result = {
			id: data.id,
			content: data.content,
			author: data.book_author || 'Unknown',
			book_title: data.book_title || 'Unknown',
			cover_url: data.book_cover_url,
			page_number: data.page_number,
			source: data.quote_source
		};

		return Response.json(result);
	} catch (error) {
		console.error('Error fetching random quote:', error);
		return Response.json(
			{ error: 'Failed to fetch quote' },
			{ status: 500 }
		);
	}
}
