'use client';

import { useRef, useEffect } from 'react';

// Default audio URL - can be updated to Supabase Storage URL later
const DEFAULT_AUDIO_URL = 'https://storage.googleapis.com/wordcy_quote-authors/music/zen.mp3';

export default function ZenAudioPlayer({ isPlaying, onPlayingChange }) {
	const audioRef = useRef(null);
	const playPromiseRef = useRef(null);

	// Control play/pause based on isPlaying prop
	useEffect(() => {
		const audio = audioRef.current;
		if (!audio) return;

		if (isPlaying) {
			// Try to play, handling browser autoplay restrictions
			playPromiseRef.current = audio.play();
			if (playPromiseRef.current !== undefined) {
				playPromiseRef.current
					.then(() => {
						playPromiseRef.current = null;
					})
					.catch((error) => {
						console.log('Audio playback prevented:', error);
						playPromiseRef.current = null;
						// User hasn't interacted with the page yet
						onPlayingChange(false);
					});
			}
		} else {
			// Wait for any pending play promise before pausing
			if (playPromiseRef.current) {
				playPromiseRef.current
					.then(() => {
						audio.pause();
					})
					.catch(() => {
						// Already failed, no need to pause
					});
				playPromiseRef.current = null;
			} else {
				audio.pause();
			}
		}
	}, [isPlaying, onPlayingChange]);

	return (
		<audio
			ref={audioRef}
			src={DEFAULT_AUDIO_URL}
			loop
			preload="auto"
			className="hidden"
		/>
	);
}
