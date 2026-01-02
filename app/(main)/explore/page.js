"use client";

import { useAuth } from "@/components/auth-provider";
import { OptimizedMasonry } from "@/components/optimized-masonry";
import { useToast } from "@/hooks/useToast";
import { useEffect, useState, useRef, useCallback } from "react";
import ensureCoverInStorage from "@/lib/storage/covers";
import { escapeSqlPattern } from "@/lib/utils";

export default function ExplorePage() {
	const { user, supabase } = useAuth();
	const { showSuccess, showError } = useToast();
	const [quotes, setQuotes] = useState([]);
	const [loading, setLoading] = useState(true);
	const [searchQuery, setSearchQuery] = useState("");
	const [selectedAuthor, setSelectedAuthor] = useState("all");
	const [page, setPage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [savingQuoteId, setSavingQuoteId] = useState(null);
	const [authors, setAuthors] = useState([]);
	const searchTimeoutRef = useRef(null);

	useEffect(() => {
		loadAuthors();
	}, []);

	useEffect(() => {
		// Debounce search using ref to avoid stale closure
		if (searchTimeoutRef.current) {
			clearTimeout(searchTimeoutRef.current);
		}

		searchTimeoutRef.current = setTimeout(
			() => {
				setPage(1);
				loadQuotes();
			},
			searchQuery ? 500 : 0
		);

		return () => {
			if (searchTimeoutRef.current) {
				clearTimeout(searchTimeoutRef.current);
			}
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [searchQuery, selectedAuthor]);

	useEffect(() => {
		loadQuotes();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [page]);

	const loadAuthors = async () => {
		try {
			const response = await fetch("/api/crawled-quotes", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ action: "get_authors" }),
			});
			const data = await response.json();
			if (response.ok) {
				setAuthors(data.authors || []);
			}
		} catch (error) {
			console.error("Error loading authors:", error);
		}
	};

	const loadQuotes = async () => {
		setLoading(true);
		try {
			const params = new URLSearchParams({
				page: page.toString(),
				limit: "12",
				random: "true",
			});

			if (selectedAuthor !== "all") {
				params.append("author", selectedAuthor);
			}

			if (searchQuery.trim()) {
				params.append("search", searchQuery.trim());
			}

			const response = await fetch(`/api/crawled-quotes?${params}`);
			const data = await response.json();

			if (response.ok) {
				setQuotes(data.quotes || []);
				setTotalPages(data.totalPages || 1);
			} else {
				console.error("Error loading quotes:", data.error);
				setQuotes([]);
			}
		} catch (error) {
			console.error("Error loading quotes:", error);
			setQuotes([]);
		} finally {
			setLoading(false);
		}
	};

	const saveQuote = async (crawledQuote) => {
		if (!user || !supabase) {
			showError("Please sign in to save quotes");
			return;
		}

		setSavingQuoteId(crawledQuote.id);
		try {
			// Prefer identifiers for dedup
			const isbn = (crawledQuote.isbn || "").trim() || null;
			const goodreadsId = (crawledQuote.goodreads_book_id || "").trim() || null;
			const title = (crawledQuote.book_title || "").trim();
			const author = (crawledQuote.author || "").trim();
			const toHttps = (url) => (url ? url.replace(/^http:\/\//i, "https://") : null);

			// 1) Find existing book by strongest identifier first
			let bookId;
			let bookLookup = null;
			if (isbn) {
				bookLookup = await supabase.from("books").select("*").eq("isbn", isbn).single();
				if (bookLookup?.data) bookId = bookLookup.data.id;
			}
			if (!bookId && goodreadsId) {
				bookLookup = await supabase.from("books").select("*").eq("google_books_id", goodreadsId).single();
				if (bookLookup?.data) bookId = bookLookup.data.id;
			}
			if (!bookId && title && author) {
				// Case-insensitive exact match (escape SQL pattern chars)
				bookLookup = await supabase
					.from("books")
					.select("*")
					.ilike("title", escapeSqlPattern(title))
					.ilike("author", escapeSqlPattern(author))
					.limit(1)
					.single();
				if (bookLookup?.data) bookId = bookLookup.data.id;
			}

			// 2) Insert if not found, handling unique conflicts gracefully
			if (!bookId) {
				// Upload cover to storage (best effort)
				let storedCoverUrl = null;
				if (crawledQuote.book_cover_url) {
					const stored = await ensureCoverInStorage(supabase, {
						isbn,
						googleBooksId: goodreadsId,
						title,
						author,
						sourceUrl: crawledQuote.book_cover_url,
					});
					storedCoverUrl = stored.publicUrl;
				}
				const { data: newBook, error: bookInsertError, status } = await supabase
					.from("books")
					.insert([
						{
							title,
							author,
							cover_url: storedCoverUrl || toHttps(crawledQuote.book_cover_url),
							thumbnail_url: storedCoverUrl || toHttps(crawledQuote.book_cover_url),
							google_books_id: goodreadsId,
							isbn,
						},
					])
					.select()
					.single();

				if (bookInsertError && status !== 409) {
					console.error("Error creating book:", bookInsertError);
					showError("Failed to save book information");
					return;
				}

				if (newBook) {
					bookId = newBook.id;
				} else {
					// Conflict (duplicate) – fetch again using identifiers
					const { data: dedupBook } = isbn
						? await supabase.from("books").select("*").eq("isbn", isbn).single()
						: goodreadsId
						? await supabase.from("books").select("*").eq("google_books_id", goodreadsId).single()
						: await supabase
								.from("books")
								.select("*")
								.ilike("title", escapeSqlPattern(title))
								.ilike("author", escapeSqlPattern(author))
								.limit(1)
								.single();
					bookId = dedupBook?.id;
				}
			} else {
				// Existing book: if missing cover_url or not Supabase URL, try to store and update
				const mustStore = !bookLookup?.data?.cover_url || !String(bookLookup?.data?.cover_url).includes('.supabase.co/storage/v1/object/public/')
				if (mustStore && crawledQuote.book_cover_url) {
					try {
						const stored = await ensureCoverInStorage(supabase, {
							isbn,
							googleBooksId: goodreadsId,
							title,
							author,
							sourceUrl: crawledQuote.book_cover_url,
						});
						if (stored.publicUrl) {
							await supabase
								.from('books')
								.update({ cover_url: stored.publicUrl, thumbnail_url: stored.publicUrl })
								.eq('id', bookId);
						}
					} catch {}
				}
			}

			if (!bookId) {
				showError("Could not find or create the book");
				return;
			}

			// 3) Save the quote (dedup enforced in DB)
			const { error: quoteError, status: quoteStatus } = await supabase
				.from("quotes")
				.insert([
					{
						user_id: user.id,
						book_id: bookId,
						content: crawledQuote.content?.trim(),
						page_number: crawledQuote.page_number,
						is_public: true,
					},
				]);

			if (quoteError && quoteStatus !== 409) {
				console.error("Error saving quote:", quoteError);
				showError("Failed to save quote");
				return;
			}

			if (quoteStatus === 409) {
				showSuccess("This quote is already in your collection.");
			} else {
				showSuccess("Quote saved to your collection!");
			}
		} catch (error) {
			console.error("Error saving quote:", error);
			showError("Failed to save quote");
		} finally {
			setSavingQuoteId(null);
		}
	};

	const clearFilters = () => {
		setSearchQuery("");
		setSelectedAuthor("all");
		setPage(1);
	};

	return (
		<div className='min-h-screen bg-gray-50 dark:bg-gray-900'>
			<div className='container mx-auto px-4 py-8'>
				<div className='max-w-7xl mx-auto'>
					{/* Header */}
					<div className='mb-8'>
						<h1 className='text-3xl font-bold text-gray-900 dark:text-white mb-4'>Explore Quotes</h1>
						<p className='text-gray-600 dark:text-gray-400'>
							Discover inspiring quotes from the most read books and save them to your personal collection
						</p>
					</div>

					{/* Filters */}
					<div className='bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8'>
						<div className='grid grid-cols-1 md:grid-cols-2 gap-4 mb-4'>
							{/* Search */}
							<div>
								<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>Search Quotes</label>
								<input
									type='text'
									placeholder='Search quotes, books, or authors...'
									value={searchQuery}
									onChange={(e) => setSearchQuery(e.target.value)}
									className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
								/>
							</div>

							{/* Author Filter */}
							<div>
								<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>Author</label>
								<select
									value={selectedAuthor}
									onChange={(e) => setSelectedAuthor(e.target.value)}
									className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
								>
									<option value='all'>All Authors</option>
									{authors.map((author) => (
										<option key={author} value={author}>
											{author}
										</option>
									))}
								</select>
							</div>
						</div>

						{/* Filter Actions */}
						<div className='flex justify-between items-center'>
							<div className='text-sm text-gray-600 dark:text-gray-400'>
								{loading ? "Loading..." : `${quotes.length} quotes found (randomly sorted)`}
							</div>

							{(searchQuery || selectedAuthor !== "all") && (
								<button
									onClick={clearFilters}
									className='px-4 py-2 text-sm bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors'
								>
									Clear Filters
								</button>
							)}
						</div>
					</div>

					{/* Optimized Masonry Grid with LCP optimization for explore quotes */}
					<OptimizedMasonry
						quotes={quotes}
						loading={loading}
						onEdit={null} // No edit functionality in explore
						onDelete={null} // No delete functionality in explore
						editingQuote={null}
						editFormData={null}
						onEditSubmit={null}
						onEditCancel={null}
						onEditFormChange={null}
						getQuoteFontSizeClass={() => "text-lg"} // Fixed size for explore
						isPublicView={true}
						// Custom props for explore page
						onSave={saveQuote}
						savingQuoteId={savingQuoteId}
						user={user}
					/>

					{/* Pagination */}
					{!loading && quotes.length > 0 && totalPages > 1 && (
						<div className='flex justify-center items-center space-x-4 mt-8'>
							<button
								onClick={() => setPage(Math.max(1, page - 1))}
								disabled={page === 1}
								className='px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
							>
								Previous
							</button>

							<span className='text-gray-600 dark:text-gray-400'>
								Page {page} of {totalPages}
							</span>

							<button
								onClick={() => setPage(Math.min(totalPages, page + 1))}
								disabled={page === totalPages}
								className='px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
							>
								Next
							</button>
						</div>
					)}

					{/* Empty State */}
					{!loading && quotes.length === 0 && (
						<div className='text-center py-12'>
							<svg className='w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
								<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' />
							</svg>
							<h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-2'>No quotes found</h3>
							<p className='text-gray-600 dark:text-gray-400 mb-4'>
								{searchQuery || selectedAuthor !== "all"
									? "Try adjusting your search filters or search terms."
									: "No quotes have been crawled yet. Check back later or contact the admin."}
							</p>
							{(searchQuery || selectedAuthor !== "all") && (
								<button onClick={clearFilters} className='px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors'>
									Clear Filters
								</button>
							)}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
