export async function GET() {
	const accessKey = process.env.UNSPLASH_ACCESS_KEY;

	if (!accessKey) {
		return Response.json(
			{ error: 'Unsplash API key not configured' },
			{ status: 500 }
		);
	}

	try {
		const response = await fetch(
			`https://api.unsplash.com/photos/random?client_id=${accessKey}&query=nature&orientation=landscape`,
			{
				next: { revalidate: 0 } // Don't cache - we want random images
			}
		);

		if (!response.ok) {
			throw new Error(`Unsplash API error: ${response.status}`);
		}

		const data = await response.json();

		return Response.json({
			url: data.urls?.regular || data.urls?.full,
			photographer: data.user?.name || 'Unknown',
			photographerUrl: data.user?.links?.html || 'https://unsplash.com',
			location: data.location?.title || data.location?.name || '',
			downloadUrl: data.links?.download_location,
		});
	} catch (error) {
		console.error('Unsplash API error:', error);
		return Response.json(
			{ error: 'Failed to fetch image from Unsplash' },
			{ status: 500 }
		);
	}
}
