'use client';

import { useState, useEffect, useRef } from 'react';

const gradients = [
	'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)', // Deep blue
	'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)', // Purple night
	'linear-gradient(135deg, #232526 0%, #414345 100%)', // Charcoal
	'linear-gradient(135deg, #2c3e50 0%, #4ca1af 100%)', // Ocean
	'linear-gradient(135deg, #373b44 0%, #4286f4 100%)', // Steel blue
	'linear-gradient(135deg, #141e30 0%, #243b55 100%)', // Midnight
	'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)', // Dark teal
];

// Generate random index outside component to satisfy lint rules
function getRandomGradientIndex() {
	return Math.floor(Math.random() * gradients.length);
}

export default function ZenBackground({ mode, unsplashPhoto, isLoading }) {
	const [imageLoaded, setImageLoaded] = useState(false);
	const [gradientIndex, setGradientIndex] = useState(0);
	const hasInitialized = useRef(false);

	// Initialize gradient index on client-side only (intentional one-time init)
	useEffect(() => {
		if (!hasInitialized.current) {
			hasInitialized.current = true;
			// eslint-disable-next-line react-hooks/set-state-in-effect
			setGradientIndex(getRandomGradientIndex());
		}
	}, []);

	// Preload Unsplash image - need to reset loaded state when URL changes
	useEffect(() => {
		if (mode === 'unsplash' && unsplashPhoto?.url) {
			const img = new window.Image();
			let cancelled = false;

			// eslint-disable-next-line react-hooks/set-state-in-effect
			setImageLoaded(false);
			img.onload = () => {
				if (!cancelled) {
					setImageLoaded(true);
				}
			};
			img.src = unsplashPhoto.url;

			return () => {
				cancelled = true;
			};
		}
	}, [mode, unsplashPhoto?.url]);

	const backgroundStyle = mode === 'unsplash' && unsplashPhoto && imageLoaded
		? {
			backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.4) 50%, rgba(0,0,0,0.9) 100%), url(${unsplashPhoto.url})`,
			backgroundSize: 'cover',
			backgroundPosition: 'center',
		}
		: {
			backgroundImage: gradients[gradientIndex],
		};

	return (
		<>
			{/* Base black background */}
			<div className="absolute inset-0 bg-black" />

			{/* Loading spinner for Unsplash */}
			{mode === 'unsplash' && (isLoading || !imageLoaded) && (
				<div className="absolute inset-0 flex items-center justify-center bg-black">
					<div className="animate-spin rounded-full h-12 w-12 border-4 border-white/20 border-t-white/80" />
				</div>
			)}

			{/* Background with gradient or image */}
			<div
				className="absolute inset-0 transition-opacity duration-1000"
				style={{
					...backgroundStyle,
					opacity: mode === 'unsplash' && (!unsplashPhoto || !imageLoaded) ? 0 : 1,
				}}
			/>
		</>
	);
}
