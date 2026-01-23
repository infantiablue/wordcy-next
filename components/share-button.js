"use client";

import { useClickOutside } from "@/hooks/useClickOutside";
import { useShareQuote } from "@/hooks/useShareQuote";
import { useShareSettings } from "@/components/share-settings-provider";
import { useToast } from "@/hooks/useToast";
import { BASE_URL } from "@/lib/constants";
import { useCallback, useRef, useState } from "react";
import ShareableQuoteImage from "./shareable-quote-image";
import ShareableQuoteImageSquare from "./shareable-quote-image-square";
import ShareableQuoteImageStory from "./shareable-quote-image-story";
import { trackEvent, GA_EVENTS } from "@/lib/analytics";

// Static size mappings - defined at module scope to avoid recreation on each render
const SIZE_CLASSES = {
	sm: "p-1.5",
	md: "p-2",
	lg: "p-2.5",
};

const ICON_SIZES = {
	sm: "w-4 h-4",
	md: "w-5 h-5",
	lg: "w-6 h-6",
};

/**
 * Share button with dropdown for quote sharing to social platforms
 * Supports: Copy Link, X (Twitter), Threads, Pinterest, Instagram, Download Image (3 formats)
 *
 * When quoteId is provided, shares via URL (wordcy.com/q/[id]) for rich previews
 * Falls back to image-based sharing when quoteId is not available
 */
export default function ShareButton({ quote, book, quoteId = null, size = "md" }) {
	const [isOpen, setIsOpen] = useState(false);
	const dropdownRef = useRef(null);
	const { landscapeRef, squareRef, storyRef, isGenerating, downloadImage } = useShareQuote();
	const { template, displayFont, brandingUrl } = useShareSettings();
	const { showSuccess } = useToast();

	// Share URL for public quotes
	const shareUrl = quoteId ? `${BASE_URL}/q/${quoteId}` : null;

	// Close dropdown on outside click using shared hook
	const closeDropdown = useCallback(() => setIsOpen(false), []);
	useClickOutside(dropdownRef, closeDropdown, isOpen);

	// Copy link to clipboard
	const copyLink = async () => {
		if (!shareUrl) return false;
		try {
			await navigator.clipboard.writeText(shareUrl);
			return true;
		} catch {
			return false;
		}
	};

	// Share to Twitter/X with URL
	const shareToTwitter = () => {
		const text = `"${quote.content.substring(0, 180)}${quote.content.length > 180 ? "..." : ""}" #quotes \n— ${book.author}, ${book.title}`;

		if (shareUrl) {
			// Share with URL - Twitter will fetch OG image automatically
			const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`;
			window.open(url, "_blank", "width=550,height=420");
		} else {
			// Fallback: just share text
			const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text + "\n\nvia wordcy.com")}`;
			window.open(url, "_blank", "width=550,height=420");
		}
	};

	// Share to Threads (copy link and open Threads)
	const shareToThreads = async () => {
		if (shareUrl) {
			await navigator.clipboard.writeText(shareUrl);
		}
		window.open("https://www.threads.net/", "_blank");
	};

	// Share to Pinterest with URL and image
	const shareToPinterest = () => {
		if (!shareUrl) return;
		const description = `"${quote.content.substring(0, 200)}${quote.content.length > 200 ? "..." : ""}" — ${book.author}, ${book.title}`;
		const imageUrl = `${BASE_URL}/api/og/pinterest?id=${quoteId}&shape=portrait`;
		const url = `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(shareUrl)}&media=${encodeURIComponent(imageUrl)}&description=${encodeURIComponent(description)}`;
		window.open(url, "_blank", "width=750,height=550");
	};

	// Share to Instagram - copy link and open app
	const shareToInstagram = async () => {
		if (shareUrl) {
			await navigator.clipboard.writeText(shareUrl);
		}
		window.open("https://www.instagram.com/", "_blank");
	};

	const handleShare = async (platform) => {
		const baseFilename = book.title.replace(/[^a-z0-9]/gi, "-");

		// Helper to track after successful action
		const trackShare = () => {
			trackEvent(GA_EVENTS.QUOTE_SHARED, {
				platform: platform,
				has_quote_id: !!quoteId,
			});
		};

		// For download actions, keep dropdown open until download completes
		// (images must stay mounted for html2canvas to capture them)
		const isDownload = platform.startsWith("download-");

		if (!isDownload) {
			setIsOpen(false);
		}

		if (platform === "copy-link") {
			const success = await copyLink();
			if (success) trackShare();
			showSuccess(success ? "Link copied!" : "Failed to copy");
		} else if (platform === "twitter") {
			shareToTwitter();
			trackShare();
			showSuccess("Opening X...");
		} else if (platform === "threads") {
			await shareToThreads();
			trackShare();
			showSuccess(shareUrl ? "Link copied! Paste in Threads." : "Opening Threads...");
		} else if (platform === "pinterest") {
			shareToPinterest();
			trackShare();
			showSuccess("Opening Pinterest...");
		} else if (platform === "instagram") {
			await shareToInstagram();
			trackShare();
			showSuccess(shareUrl ? "Link copied! Paste in Instagram." : "Opening Instagram...");
		} else if (platform === "download-landscape") {
			await downloadImage("landscape", `${baseFilename}-quote.png`, displayFont);
			trackShare();
			setIsOpen(false);
			showSuccess("Image downloaded!");
		} else if (platform === "download-square") {
			await downloadImage("square", `${baseFilename}-quote-square.png`, displayFont);
			trackShare();
			setIsOpen(false);
			showSuccess("Square image downloaded!");
		} else if (platform === "download-story") {
			await downloadImage("story", `${baseFilename}-quote-story.png`, displayFont);
			trackShare();
			setIsOpen(false);
			showSuccess("Story image downloaded!");
		}
	};


	return (
		<div className='relative' ref={dropdownRef}>
			{/* Hidden shareable images - only rendered when dropdown is open (lazy) */}
			{isOpen && (
				<>
					<ShareableQuoteImage ref={landscapeRef} quote={quote} book={book} template={template} fontFamily={displayFont} brandingUrl={brandingUrl} />
					<ShareableQuoteImageSquare ref={squareRef} quote={quote} book={book} template={template} fontFamily={displayFont} brandingUrl={brandingUrl} />
					<ShareableQuoteImageStory ref={storyRef} quote={quote} book={book} template={template} fontFamily={displayFont} brandingUrl={brandingUrl} />
				</>
			)}

			{/* Share button */}
			<button
				onClick={() => setIsOpen(!isOpen)}
				disabled={isGenerating}
				className={`${SIZE_CLASSES[size]} rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 cursor-pointer`}
				title='Share quote'
				aria-label='Share quote'
			>
				{isGenerating ? (
					<svg
						className={`${ICON_SIZES[size]} animate-spin text-gray-600 dark:text-gray-300`}
						fill='none'
						viewBox='0 0 24 24'
						role='status'
						aria-label='Generating image'
					>
						<circle className='opacity-25' cx='12' cy='12' r='10' stroke='currentColor' strokeWidth='4' />
						<path
							className='opacity-75'
							fill='currentColor'
							d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'
						/>
					</svg>
				) : (
					<svg className={`${ICON_SIZES[size]} text-gray-600 dark:text-gray-300`} fill='none' stroke='currentColor' viewBox='0 0 24 24'>
						<path
							strokeLinecap='round'
							strokeLinejoin='round'
							strokeWidth={2}
							d='M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z'
						/>
					</svg>
				)}
			</button>

			{/* Dropdown menu - opens upward to avoid overflow:hidden clipping */}
			{isOpen && (
				<div className='absolute right-0 bottom-full mb-2 w-56 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-50'>
					{/* Copy Link - only shown for public quotes with ID */}
					{shareUrl && (
						<button
							onClick={() => handleShare("copy-link")}
							className='w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 cursor-pointer'
						>
							<svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24' aria-hidden='true'>
								<path
									strokeLinecap='round'
									strokeLinejoin='round'
									strokeWidth={2}
									d='M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1'
								/>
							</svg>
							Copy Link
						</button>
					)}
					<button
						onClick={() => handleShare("twitter")}
						className='w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 cursor-pointer'
					>
						<svg className='w-4 h-4' viewBox='0 0 24 24' fill='currentColor' aria-hidden='true'>
							<path d='M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z' />
						</svg>
						Share on X
					</button>
					<button
						onClick={() => handleShare("threads")}
						className='w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 cursor-pointer'
					>
						<svg className='w-4 h-4' viewBox='0 0 24 24' fill='currentColor' aria-hidden='true'>
							<path d='M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.96-.065-1.17.408-2.243 1.33-3.023.88-.744 2.084-1.158 3.39-1.165.928-.006 1.79.142 2.58.378.04-.64.024-1.263-.056-1.856l2.07-.341c.143.865.168 1.768.071 2.69 1.092.574 1.913 1.312 2.456 2.193.764 1.237.984 2.737.62 4.217-.494 2.01-1.681 3.625-3.428 4.665-1.643.978-3.678 1.478-6.05 1.478l-.053.002zm1.232-8.339c-.936-.006-1.753.193-2.295.56-.467.315-.69.729-.666 1.229.024.476.26.89.685 1.197.476.344 1.14.517 1.922.499 1.104-.043 1.965-.432 2.558-1.16.373-.459.63-1.022.787-1.692-.878-.41-1.896-.627-2.991-.633z' />
						</svg>
						Share on Threads
					</button>
					{shareUrl && (
						<button
							onClick={() => handleShare("pinterest")}
							className='w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 cursor-pointer'
						>
							<svg className='w-4 h-4' viewBox='0 0 24 24' fill='currentColor' aria-hidden='true'>
								<path d='M12 0C5.373 0 0 5.373 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z' />
							</svg>
							Pin on Pinterest
						</button>
					)}
					<button
						onClick={() => handleShare("instagram")}
						className='w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 cursor-pointer'
					>
						<svg className='w-4 h-4' viewBox='0 0 24 24' fill='currentColor' aria-hidden='true'>
							<path d='M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z' />
						</svg>
						Share on Instagram
					</button>

					{/* Download section with format options */}
					<div className='border-t border-gray-200 dark:border-gray-700 my-1' />
					<div className='px-4 py-1.5'>
						<span className='text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider'>Download Image</span>
					</div>
					<button
						onClick={() => handleShare("download-landscape")}
						className='w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 cursor-pointer'
					>
						<svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24' aria-hidden='true'>
							<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4' />
						</svg>
						<span className='flex-1'>Landscape</span>
						<span className='text-xs text-gray-400'>16:9</span>
					</button>
					<button
						onClick={() => handleShare("download-square")}
						className='w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 cursor-pointer'
					>
						<svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24' aria-hidden='true'>
							<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4' />
						</svg>
						<span className='flex-1'>Square</span>
						<span className='text-xs text-gray-400'>1:1</span>
					</button>
					<button
						onClick={() => handleShare("download-story")}
						className='w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 cursor-pointer'
					>
						<svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24' aria-hidden='true'>
							<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4' />
						</svg>
						<span className='flex-1'>Story</span>
						<span className='text-xs text-gray-400'>9:16</span>
					</button>
				</div>
			)}

		</div>
	);
}
