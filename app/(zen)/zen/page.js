"use client";

import { useAuth } from "@/components/auth-provider";
import ZenAudioPlayer from "@/components/zen/ZenAudioPlayer";
import ZenBackground from "@/components/zen/ZenBackground";
import ZenControls from "@/components/zen/ZenControls";
import ZenQuoteDisplay from "@/components/zen/ZenQuoteDisplay";
import { ZenPersonalModal } from "@/components/zen/ZenPersonalModal";
import { trackEvent, GA_EVENTS } from "@/lib/analytics";
import { useCallback, useEffect, useRef, useState } from "react";

export default function ZenPage() {
	const { user } = useAuth();
	const containerRef = useRef(null);

	// Quote state
	const [currentQuote, setCurrentQuote] = useState(null);
	const [quoteSource, setQuoteSource] = useState("explore"); // 'all' | 'personal' | 'explore'
	const [isQuoteLoading, setIsQuoteLoading] = useState(true);

	// Background state
	const [backgroundMode, setBackgroundMode] = useState("gradient"); // 'gradient' | 'unsplash'
	const [unsplashPhoto, setUnsplashPhoto] = useState(null);
	const [isBackgroundLoading, setIsBackgroundLoading] = useState(false);

	// Audio state
	const [isAudioPlaying, setIsAudioPlaying] = useState(false);

	// Auto-play state
	const [isAutoPlay, setIsAutoPlay] = useState(true);
	const autoPlayInterval = 30000; // 30 seconds

	// UI state
	const [isFullscreen, setIsFullscreen] = useState(false);
	const [showControls, setShowControls] = useState(true);
	const [showPersonalModal, setShowPersonalModal] = useState(false);
	const hideControlsTimeout = useRef(null);
	const hasFetchedInitialQuote = useRef(false);

	// Load preferences from localStorage
	useEffect(() => {
		const savedPrefs = localStorage.getItem("zenPreferences");
		if (savedPrefs) {
			try {
				const prefs = JSON.parse(savedPrefs);
				if (prefs.backgroundMode) setBackgroundMode(prefs.backgroundMode);
				if (prefs.quoteSource) setQuoteSource(prefs.quoteSource);
				if (typeof prefs.isAutoPlay === "boolean") setIsAutoPlay(prefs.isAutoPlay);
			} catch (e) {
				console.error("Failed to parse zen preferences:", e);
			}
		}
	}, []);

	// Save preferences to localStorage
	useEffect(() => {
		try {
			localStorage.setItem(
				"zenPreferences",
				JSON.stringify({
					backgroundMode,
					quoteSource,
					isAutoPlay,
				})
			);
		} catch (e) {
			// localStorage may be unavailable in private browsing
			console.error("Failed to save zen preferences:", e);
		}
	}, [backgroundMode, quoteSource, isAutoPlay]);

	// Fetch random quote
	const fetchQuote = useCallback(async () => {
		setIsQuoteLoading(true);
		try {
			const source = !user && quoteSource === "personal" ? "explore" : quoteSource;
			const response = await fetch(`/api/zen/random-quote?source=${source}`);
			if (response.ok) {
				const data = await response.json();
				setCurrentQuote(data);
			}
		} catch (error) {
			console.error("Failed to fetch quote:", error);
		} finally {
			setIsQuoteLoading(false);
		}
	}, [quoteSource, user]);

	// Fetch Unsplash photo
	const fetchUnsplashPhoto = useCallback(async () => {
		if (backgroundMode !== "unsplash") return;

		setIsBackgroundLoading(true);
		try {
			const response = await fetch("/api/zen/unsplash");
			if (response.ok) {
				const data = await response.json();
				setUnsplashPhoto(data);
			}
		} catch (error) {
			console.error("Failed to fetch Unsplash photo:", error);
			// Fallback to gradient on error
			setBackgroundMode("gradient");
		} finally {
			setIsBackgroundLoading(false);
		}
	}, [backgroundMode]);

	// Initial load - run once on mount (ref prevents React Strict Mode double-fetch)
	useEffect(() => {
		if (hasFetchedInitialQuote.current) return;
		hasFetchedInitialQuote.current = true;
		fetchQuote();
		// Track zen mode entry
		trackEvent(GA_EVENTS.ZEN_MODE_ENTERED);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		if (backgroundMode === "unsplash" && !unsplashPhoto) {
			fetchUnsplashPhoto();
		}
	}, [backgroundMode, unsplashPhoto, fetchUnsplashPhoto]);

	// Fullscreen handling
	const toggleFullscreen = useCallback(() => {
		if (!document.fullscreenElement) {
			const elem = containerRef.current;
			if (elem.requestFullscreen) {
				elem.requestFullscreen();
			} else if (elem.webkitRequestFullscreen) {
				elem.webkitRequestFullscreen();
			} else if (elem.msRequestFullscreen) {
				elem.msRequestFullscreen();
			}
			setIsFullscreen(true);
		} else {
			if (document.exitFullscreen) {
				document.exitFullscreen();
			} else if (document.webkitExitFullscreen) {
				document.webkitExitFullscreen();
			} else if (document.msExitFullscreen) {
				document.msExitFullscreen();
			}
			setIsFullscreen(false);
		}
	}, []);

	// Handle next quote - single function for advancing to next quote (DRY)
	const handleNextQuote = useCallback(() => {
		fetchQuote();
		if (backgroundMode === "unsplash") {
			setUnsplashPhoto(null); // useEffect will trigger fetchUnsplashPhoto
		}
	}, [fetchQuote, backgroundMode]);

	// Auto-play quotes every 15 seconds
	useEffect(() => {
		if (!isAutoPlay) return;

		const timer = setInterval(handleNextQuote, autoPlayInterval);
		return () => clearInterval(timer);
	}, [isAutoPlay, handleNextQuote]);

	// Auto-hide controls
	const resetControlsTimeout = useCallback(() => {
		setShowControls(true);
		if (hideControlsTimeout.current) {
			clearTimeout(hideControlsTimeout.current);
		}
		hideControlsTimeout.current = setTimeout(() => {
			setShowControls(false);
		}, 3000);
	}, []);

	// Listen for fullscreen changes
	useEffect(() => {
		const handleFullscreenChange = () => {
			setIsFullscreen(!!document.fullscreenElement);
		};

		document.addEventListener("fullscreenchange", handleFullscreenChange);
		document.addEventListener("webkitfullscreenchange", handleFullscreenChange);

		return () => {
			document.removeEventListener("fullscreenchange", handleFullscreenChange);
			document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
		};
	}, []);

	// Combined keyboard and mouse event handlers
	useEffect(() => {
		const handleMouseMove = () => resetControlsTimeout();

		const handleKeyDown = (e) => {
			// Always reset controls timeout on any key press
			resetControlsTimeout();

			// Ignore shortcuts if typing in an input
			if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

			switch (e.key.toLowerCase()) {
				case " ":
					e.preventDefault();
					setIsAudioPlaying((prev) => !prev);
					break;
				case "f":
					e.preventDefault();
					toggleFullscreen();
					break;
				case "n":
				case "arrowright":
					e.preventDefault();
					handleNextQuote();
					break;
				case "escape":
					if (isFullscreen) {
						toggleFullscreen();
					}
					break;
			}
		};

		window.addEventListener("mousemove", handleMouseMove);
		window.addEventListener("keydown", handleKeyDown);

		resetControlsTimeout();

		return () => {
			window.removeEventListener("mousemove", handleMouseMove);
			window.removeEventListener("keydown", handleKeyDown);
			if (hideControlsTimeout.current) {
				clearTimeout(hideControlsTimeout.current);
			}
		};
	}, [resetControlsTimeout, toggleFullscreen, handleNextQuote, isFullscreen]);

	// Handle background mode change
	const handleBackgroundModeChange = useCallback(
		(mode) => {
			setBackgroundMode(mode);
			if (mode === "unsplash" && !unsplashPhoto) {
				fetchUnsplashPhoto();
			}
		},
		[unsplashPhoto, fetchUnsplashPhoto]
	);

	// Handle quote source change with auth check for "personal"
	const handleQuoteSourceChange = useCallback(
		(newSource) => {
			if (newSource === "personal" && !user) {
				// Show modal for unauthenticated users trying to access personal quotes
				setShowPersonalModal(true);
				return;
			}
			setQuoteSource(newSource);
		},
		[user]
	);

	return (
		<div ref={containerRef} className='fixed inset-0 overflow-hidden select-none'>
			<ZenBackground mode={backgroundMode} unsplashPhoto={unsplashPhoto} isLoading={isBackgroundLoading} />

			<ZenQuoteDisplay quote={currentQuote} isLoading={isQuoteLoading} />

			<ZenControls
				visible={showControls}
				quoteSource={quoteSource}
				onQuoteSourceChange={handleQuoteSourceChange}
				backgroundMode={backgroundMode}
				onBackgroundModeChange={handleBackgroundModeChange}
				isFullscreen={isFullscreen}
				onToggleFullscreen={toggleFullscreen}
				isAudioPlaying={isAudioPlaying}
				onToggleAudio={() => setIsAudioPlaying((prev) => !prev)}
				isAutoPlay={isAutoPlay}
				onToggleAutoPlay={() => setIsAutoPlay((prev) => !prev)}
				onNextQuote={handleNextQuote}
				hasUser={!!user}
			/>

			{/* Personal Sanctuary Modal for unauthenticated users */}
			<ZenPersonalModal
				isOpen={showPersonalModal}
				onClose={() => setShowPersonalModal(false)}
			/>

			{unsplashPhoto && backgroundMode === "unsplash" && (
				<div
					className={`absolute bottom-4 right-4 text-white/60 text-sm transition-opacity duration-300 ${showControls ? "opacity-100" : "opacity-0"}`}
				>
					<span>{unsplashPhoto.location}</span>
					{unsplashPhoto.location && unsplashPhoto.photographer && <span className='mx-2'>·</span>}
					<a href={unsplashPhoto.photographerUrl} target='_blank' rel='noopener noreferrer' className='hover:text-white transition-colors'>
						Photo by {unsplashPhoto.photographer}
					</a>
				</div>
			)}

			<ZenAudioPlayer isPlaying={isAudioPlaying} onPlayingChange={setIsAudioPlaying} />
		</div>
	);
}
