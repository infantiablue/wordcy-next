"use client";

import { useAuth } from "@/components/auth-provider";
import DefaultBookCover from "@/components/default-book-cover";
import { getBookCoverUrl } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function DashboardPage() {
	const { user, supabase } = useAuth();
	const [stats, setStats] = useState({ books: 0, quotes: 0, publicQuotes: 0 });
	const [recentQuotes, setRecentQuotes] = useState([]);
	const [recentBooks, setRecentBooks] = useState([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		if (user && supabase) {
			fetchDashboardData();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [user, supabase]);

	const fetchDashboardData = async () => {
		try {
			// Fetch all saved quotes via user_saves (includes both user-created and saved crawled quotes)
			const { data: savesData } = await supabase
				.from("user_saves")
				.select(
					`
          id,
          created_at,
          quotes (
            id,
            is_public,
            content,
            book_id,
            books (
              id,
              title,
              author,
              thumbnail_url,
              cover_url
            )
          )
        `
				)
				.eq("user_id", user.id)
				.order("created_at", { ascending: false });

			// Calculate stats from saved quotes
			const uniqueBooks = new Set();
			let publicQuotesCount = 0;

			savesData?.forEach((save) => {
				if (save.quotes?.book_id) {
					uniqueBooks.add(save.quotes.book_id);
				}
				if (save.quotes?.is_public) {
					publicQuotesCount++;
				}
			});

			setStats({
				books: uniqueBooks.size,
				quotes: savesData?.length || 0,
				publicQuotes: publicQuotesCount,
			});

			// Get recent quotes (first 4)
			const recentQuotesData =
				savesData?.slice(0, 4).map((save) => ({
					...save.quotes,
					saved_at: save.created_at,
				})) || [];
			setRecentQuotes(recentQuotesData);

			// Extract unique books from all saved quotes for recent books section
			if (savesData && savesData.length > 0) {
				const booksMap = new Map();
				savesData.forEach((save) => {
					if (save.quotes?.books && !booksMap.has(save.quotes.books.id)) {
						booksMap.set(save.quotes.books.id, save.quotes.books);
					}
				});
				setRecentBooks(Array.from(booksMap.values()).slice(0, 6));
			}
		} catch (error) {
			console.error("Error fetching dashboard data:", error);
		} finally {
			setLoading(false);
		}
	};

	if (!user) {
		return (
			<div className='min-h-screen flex items-center justify-center px-4'>
				<div className='text-center max-w-md mx-auto'>
					<div className='w-20 h-20 bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-amber-500/25'>
						<svg className='w-10 h-10 text-white' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
							<path
								strokeLinecap='round'
								strokeLinejoin='round'
								strokeWidth={2}
								d='M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z'
							/>
						</svg>
					</div>
					<h2 className='text-3xl font-bold text-slate-900 dark:text-white mb-4'>Welcome to Wordcy</h2>
					<p className='text-slate-600 dark:text-slate-400 mb-8 text-lg'>Sign in to start collecting your favorite book quotes</p>
					<Link
						href='/auth/login'
						className='inline-flex items-center px-6 py-3 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-xl hover:from-amber-700 hover:to-orange-700 transition-all duration-200 font-medium shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-105'
					>
						Sign In to Continue
						<svg className='w-5 h-5 ml-2' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
							<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M17 8l4 4m0 0l-4 4m4-4H3' />
						</svg>
					</Link>
				</div>
			</div>
		);
	}

	if (loading) {
		return (
			<div className='min-h-screen flex items-center justify-center px-4'>
				<div className='text-center'>
					<div className='relative'>
						<div className='w-16 h-16 border-4 border-amber-200 dark:border-amber-800 rounded-full animate-spin border-t-amber-600 dark:border-t-amber-400 mx-auto'></div>
						<div className='absolute inset-0 w-16 h-16 border-4 border-transparent rounded-full animate-ping border-t-amber-400 mx-auto'></div>
					</div>
					<p className='text-slate-600 dark:text-slate-400 mt-6 text-lg'>Loading your dashboard...</p>
				</div>
			</div>
		);
	}

	return (
		<div className='min-h-screen'>
			<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
				{/* Header */}
				<div className='mb-6'>
					<div className='flex items-center space-x-4 mb-6 pl-2'>
						<div>
							<h1 className='text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent'>
								Welcome back!
							</h1>
							<p className='text-slate-600 dark:text-slate-400 text-lg'>Here&apos;s what&apos;s happening with your quote collection</p>
						</div>
					</div>
				</div>

				{/* Stats Cards */}
				<div className='grid grid-cols-1 md:grid-cols-3 gap-6 mb-12'>
					<div className='group relative bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-6 shadow-lg shadow-amber-500/5 dark:shadow-amber-500/5 border border-slate-200/50 dark:border-slate-700/50 hover:shadow-xl hover:shadow-amber-500/10 transition-all duration-300'>
						<div className='flex items-center'>
							<div className='relative'>
								<div className='w-12 h-12 bg-gradient-to-r from-amber-500 to-amber-600 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/25'>
									<svg className='w-6 h-6 text-white' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
										<path
											strokeLinecap='round'
											strokeLinejoin='round'
											strokeWidth={2}
											d='M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z'
										/>
									</svg>
								</div>
								<div className='absolute -inset-1 bg-gradient-to-r from-amber-500 to-amber-600 rounded-xl blur opacity-20 group-hover:opacity-30 transition duration-300'></div>
							</div>
							<div className='ml-6'>
								<p className='text-3xl font-bold text-slate-900 dark:text-white mb-1'>{stats.quotes}</p>
								<p className='text-slate-600 dark:text-slate-400 font-medium'>Total Quotes</p>
							</div>
						</div>
					</div>

					<div className='group relative bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-6 shadow-lg shadow-orange-500/5 dark:shadow-orange-500/5 border border-slate-200/50 dark:border-slate-700/50 hover:shadow-xl hover:shadow-orange-500/10 transition-all duration-300'>
						<div className='flex items-center'>
							<div className='relative'>
								<div className='w-12 h-12 bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/25'>
									<svg className='w-6 h-6 text-white' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
										<path
											strokeLinecap='round'
											strokeLinejoin='round'
											strokeWidth={2}
											d='M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253'
										/>
									</svg>
								</div>
								<div className='absolute -inset-1 bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl blur opacity-20 group-hover:opacity-30 transition duration-300'></div>
							</div>
							<div className='ml-6'>
								<p className='text-3xl font-bold text-slate-900 dark:text-white mb-1'>{stats.books}</p>
								<p className='text-slate-600 dark:text-slate-400 font-medium'>Books</p>
							</div>
						</div>
					</div>

					<div className='group relative bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-6 shadow-lg shadow-amber-500/5 dark:shadow-amber-500/5 border border-slate-200/50 dark:border-slate-700/50 hover:shadow-xl hover:shadow-amber-500/10 transition-all duration-300'>
						<div className='flex items-center'>
							<div className='relative'>
								<div className='w-12 h-12 bg-gradient-to-r from-amber-600 to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/25'>
									<svg className='w-6 h-6 text-white' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
										<path
											strokeLinecap='round'
											strokeLinejoin='round'
											strokeWidth={2}
											d='M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m9.032 4.026a9.001 9.001 0 10-13.432 0m13.432 0A9.004 9.004 0 0012 21a9.004 9.004 0 00-5.716-2.684'
										/>
									</svg>
								</div>
								<div className='absolute -inset-1 bg-gradient-to-r from-amber-600 to-orange-600 rounded-xl blur opacity-20 group-hover:opacity-30 transition duration-300'></div>
							</div>
							<div className='ml-6'>
								<p className='text-3xl font-bold text-slate-900 dark:text-white mb-1'>{stats.publicQuotes}</p>
								<p className='text-slate-600 dark:text-slate-400 font-medium'>Public Quotes</p>
							</div>
						</div>
					</div>
				</div>

				<div className='grid lg:grid-cols-2 gap-8'>
					{/* Recent Quotes */}
					<div className='bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-8 shadow-lg border border-slate-200/50 dark:border-slate-700/50'>
						<div className='flex justify-between items-center mb-6'>
							<h2 className='text-2xl font-bold text-slate-900 dark:text-white'>Recent Quotes</h2>
							<Link
								href='/quotes'
								className='text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 text-sm font-semibold transition-colors'
							>
								View all →
							</Link>
						</div>

						{recentQuotes.length > 0 ? (
							<div className='space-y-6'>
								{recentQuotes.map((quote) => (
									<div key={quote.id} className='relative pl-6 border-l-4 border-amber-200 dark:border-amber-800'>
										<blockquote className='text-slate-700 dark:text-slate-300 italic text-lg leading-relaxed mb-3'>
											&ldquo;{quote.content.substring(0, 120)}
											{quote.content.length > 120 ? "..." : ""}&rdquo;
										</blockquote>
										<p className='text-sm text-slate-600 dark:text-slate-400 font-medium'>
											— {quote.books?.author} • {quote.books?.title}
										</p>
									</div>
								))}
							</div>
						) : (
							<div className='text-center py-12'>
								<div className='w-16 h-16 bg-amber-100 dark:bg-amber-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4'>
									<svg className='w-8 h-8 text-amber-600 dark:text-amber-400' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
										<path
											strokeLinecap='round'
											strokeLinejoin='round'
											strokeWidth={2}
											d='M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z'
										/>
									</svg>
								</div>
								<p className='text-slate-500 dark:text-slate-400 mb-4'>No quotes yet</p>
								<Link
									href='/quotes/new'
									className='inline-flex items-center px-4 py-2 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg hover:from-amber-700 hover:to-orange-700 transition-all duration-200 text-sm font-medium shadow-lg shadow-amber-500/25'
								>
									Add your first quote
								</Link>
							</div>
						)}
					</div>

					{/* Recent Books */}
					<div className='bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl p-8 shadow-lg border border-slate-200/50 dark:border-slate-700/50'>
						<div className='flex justify-between items-center mb-6'>
							<h2 className='text-2xl font-bold text-slate-900 dark:text-white'>Recent Books</h2>
							<Link
								href='/books'
								className='text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 text-sm font-semibold transition-colors'
							>
								View all →
							</Link>
						</div>

						{recentBooks.length > 0 ? (
							<div className='grid grid-cols-3 gap-6'>
								{recentBooks.map((book) => (
									<Link key={book.id} href={`/books/${book.id}`} className='group block'>
										<div className='mb-3 group-hover:scale-105 transition-transform duration-300'>
											{getBookCoverUrl(book) ? (
												<div className='aspect-[2/3] bg-slate-100 dark:bg-slate-700 rounded-xl overflow-hidden shadow-lg'>
													<Image
														src={getBookCoverUrl(book)}
														alt={book.title}
														width={80}
														height={120}
														className='w-full h-full object-cover'
														onError={(e) => {
															e.target.style.display = "none";
															e.target.nextSibling.style.display = "block";
														}}
													/>
													<div style={{ display: "none" }}>
														<DefaultBookCover title={book.title} author={book.author} width={80} height={120} />
													</div>
												</div>
											) : (
												<DefaultBookCover title={book.title} author={book.author} width={80} height={120} />
											)}
										</div>
										<div>
											<p className='text-sm font-semibold text-slate-900 dark:text-white line-clamp-2 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors'>
												{book.title}
											</p>
											<p className='text-xs text-slate-600 dark:text-slate-400 line-clamp-1 mt-1'>{book.author}</p>
										</div>
									</Link>
								))}
							</div>
						) : (
							<div className='text-center py-12'>
								<div className='w-16 h-16 bg-orange-100 dark:bg-orange-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4'>
									<svg className='w-8 h-8 text-orange-600 dark:text-orange-400' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
										<path
											strokeLinecap='round'
											strokeLinejoin='round'
											strokeWidth={2}
											d='M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253'
										/>
									</svg>
								</div>
								<p className='text-slate-500 dark:text-slate-400 mb-4'>No books yet</p>
								<Link
									href='/explore'
									className='inline-flex items-center px-4 py-2 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg hover:from-amber-700 hover:to-orange-700 transition-all duration-200 text-sm font-medium shadow-lg shadow-amber-500/25'
								>
									Explore quotes to get started
								</Link>
							</div>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
