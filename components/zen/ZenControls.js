"use client";

import Link from "next/link";

const ControlButton = ({ onClick, title, children, active = false, disabled = false }) => (
	<button
		onClick={onClick}
		title={title}
		disabled={disabled}
		className={`
			p-3 rounded-full backdrop-blur-sm text-white transition-all duration-200
			focus:outline-none focus:ring-2 focus:ring-white/50
			${active ? "bg-white/30" : "bg-white/10 hover:bg-white/20"}
			${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
		`}
	>
		{children}
	</button>
);

// Icons as simple SVG components
const ArrowLeftIcon = () => (
	<svg xmlns='http://www.w3.org/2000/svg' className='h-5 w-5' viewBox='0 0 20 20' fill='currentColor'>
		<path
			fillRule='evenodd'
			d='M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z'
			clipRule='evenodd'
		/>
	</svg>
);

const PlayIcon = () => (
	<svg xmlns='http://www.w3.org/2000/svg' className='h-5 w-5' viewBox='0 0 20 20' fill='currentColor'>
		<path
			fillRule='evenodd'
			d='M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z'
			clipRule='evenodd'
		/>
	</svg>
);

const PauseIcon = () => (
	<svg xmlns='http://www.w3.org/2000/svg' className='h-5 w-5' viewBox='0 0 20 20' fill='currentColor'>
		<path
			fillRule='evenodd'
			d='M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z'
			clipRule='evenodd'
		/>
	</svg>
);

const ExpandIcon = () => (
	<svg xmlns='http://www.w3.org/2000/svg' className='h-5 w-5' viewBox='0 0 20 20' fill='currentColor'>
		<path
			fillRule='evenodd'
			d='M3 4a1 1 0 011-1h4a1 1 0 010 2H6.414l2.293 2.293a1 1 0 11-1.414 1.414L5 6.414V8a1 1 0 01-2 0V4zm9 1a1 1 0 010-2h4a1 1 0 011 1v4a1 1 0 01-2 0V6.414l-2.293 2.293a1 1 0 11-1.414-1.414L13.586 5H12zm-9 7a1 1 0 012 0v1.586l2.293-2.293a1 1 0 111.414 1.414L6.414 15H8a1 1 0 010 2H4a1 1 0 01-1-1v-4zm13-1a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 010-2h1.586l-2.293-2.293a1 1 0 111.414-1.414L15 13.586V12a1 1 0 011-1z'
			clipRule='evenodd'
		/>
	</svg>
);

const CollapseIcon = () => (
	<svg xmlns='http://www.w3.org/2000/svg' className='h-5 w-5' viewBox='0 0 20 20' fill='currentColor'>
		<path fillRule='evenodd' d='M5 10a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1z' clipRule='evenodd' />
	</svg>
);

const RefreshIcon = () => (
	<svg xmlns='http://www.w3.org/2000/svg' className='h-5 w-5' viewBox='0 0 20 20' fill='currentColor'>
		<path
			fillRule='evenodd'
			d='M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z'
			clipRule='evenodd'
		/>
	</svg>
);

const PhotoIcon = () => (
	<svg xmlns='http://www.w3.org/2000/svg' className='h-5 w-5' viewBox='0 0 20 20' fill='currentColor'>
		<path fillRule='evenodd' d='M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z' clipRule='evenodd' />
	</svg>
);

const GradientIcon = () => (
	<svg xmlns='http://www.w3.org/2000/svg' className='h-5 w-5' viewBox='0 0 20 20' fill='currentColor'>
		<path d='M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z' />
	</svg>
);

const UserIcon = () => (
	<svg xmlns='http://www.w3.org/2000/svg' className='h-5 w-5' viewBox='0 0 20 20' fill='currentColor'>
		<path fillRule='evenodd' d='M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z' clipRule='evenodd' />
	</svg>
);

const GlobeIcon = () => (
	<svg xmlns='http://www.w3.org/2000/svg' className='h-5 w-5' viewBox='0 0 20 20' fill='currentColor'>
		<path
			fillRule='evenodd'
			d='M10 18a8 8 0 100-16 8 8 0 000 16zM4.332 8.027a6.012 6.012 0 011.912-2.706C6.512 5.73 6.974 6 7.5 6A1.5 1.5 0 019 7.5V8a2 2 0 004 0 2 2 0 011.523-1.943A5.977 5.977 0 0116 10c0 .34-.028.675-.083 1H15a2 2 0 00-2 2v2.197A5.973 5.973 0 0110 16v-2a2 2 0 00-2-2 2 2 0 01-2-2 2 2 0 00-1.668-1.973z'
			clipRule='evenodd'
		/>
	</svg>
);

const ShuffleIcon = () => (
	<svg xmlns='http://www.w3.org/2000/svg' className='h-5 w-5' viewBox='0 0 20 20' fill='currentColor'>
		<path d='M7.707 3.293A1 1 0 006.293 4.707L9.586 8l-3.293 3.293a1 1 0 101.414 1.414l4-4a1 1 0 000-1.414l-4-4z' />
		<path d='M12.293 3.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L15.586 8l-3.293-3.293a1 1 0 010-1.414z' />
	</svg>
);

// Note: AutoPlayIcon reuses PlayIcon, AutoPauseIcon reuses PauseIcon (same icons)

export default function ZenControls({
	visible,
	quoteSource,
	onQuoteSourceChange,
	backgroundMode,
	onBackgroundModeChange,
	isFullscreen,
	onToggleFullscreen,
	isAudioPlaying,
	onToggleAudio,
	isAutoPlay,
	onToggleAutoPlay,
	onNextQuote,
	hasUser,
}) {
	return (
		<div
			className={`
				absolute inset-x-0 top-0 p-4 md:p-6
				flex items-start justify-between
				transition-opacity duration-300
				${visible ? "opacity-100" : "opacity-0 pointer-events-none"}
			`}
		>
			{/* Left controls - Navigation & Audio */}
			<div className='flex items-center gap-2 md:gap-3'>
				<Link
					href='/dashboard'
					className='p-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white transition-all duration-200'
					title='Back to Dashboard'
				>
					<ArrowLeftIcon />
				</Link>

				<ControlButton onClick={onToggleAudio} title={isAudioPlaying ? "Pause Music (Space)" : "Play Music (Space)"} active={isAudioPlaying}>
					{isAudioPlaying ? <PauseIcon /> : <PlayIcon />}
				</ControlButton>

				<ControlButton onClick={onToggleFullscreen} title={isFullscreen ? "Exit Fullscreen (F)" : "Enter Fullscreen (F)"}>
					{isFullscreen ? <CollapseIcon /> : <ExpandIcon />}
				</ControlButton>
			</div>

			{/* Right controls - Source, Background, Next */}
			<div className='flex items-center gap-2 md:gap-3'>
				{/* Quote source selector */}
				<div className='flex items-center bg-white/10 backdrop-blur-sm rounded-full p-1'>
					<button
						onClick={() => onQuoteSourceChange("explore")}
						title='Explore Quotes'
						className={`p-2 rounded-full transition-all duration-200 cursor-pointer ${
							quoteSource === "explore" ? "bg-white/30 text-white" : "text-white/70 hover:text-white"
						}`}
					>
						<GlobeIcon />
					</button>
					{hasUser && (
						<button
							onClick={() => onQuoteSourceChange("personal")}
							title='My Quotes'
							className={`p-2 rounded-full transition-all duration-200 cursor-pointer ${
								quoteSource === "personal" ? "bg-white/30 text-white" : "text-white/70 hover:text-white"
							}`}
						>
							<UserIcon />
						</button>
					)}
					<button
						onClick={() => onQuoteSourceChange("all")}
						title='All Quotes'
						disabled={!hasUser}
						className={`p-2 rounded-full transition-all duration-200 ${
							quoteSource === "all" ? "bg-white/30 text-white" : "text-white/70 hover:text-white"
						} ${!hasUser ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
					>
						<ShuffleIcon />
					</button>
				</div>

				{/* Background mode selector */}
				<div className='flex items-center bg-white/10 backdrop-blur-sm rounded-full p-1'>
					<button
						onClick={() => onBackgroundModeChange("gradient")}
						title='Gradient Background'
						className={`p-2 rounded-full transition-all duration-200 cursor-pointer ${
							backgroundMode === "gradient" ? "bg-white/30 text-white" : "text-white/70 hover:text-white"
						}`}
					>
						<GradientIcon />
					</button>
					<button
						onClick={() => onBackgroundModeChange("unsplash")}
						title='Photo Background'
						className={`p-2 rounded-full transition-all duration-200 cursor-pointer ${
							backgroundMode === "unsplash" ? "bg-white/30 text-white" : "text-white/70 hover:text-white"
						}`}
					>
						<PhotoIcon />
					</button>
				</div>

				{/* Auto-play toggle */}
				<ControlButton onClick={onToggleAutoPlay} title={isAutoPlay ? "Pause Auto-play (30s)" : "Start Auto-play (15s)"} active={isAutoPlay}>
					{isAutoPlay ? <PauseIcon /> : <PlayIcon />}
				</ControlButton>

				<ControlButton onClick={onNextQuote} title='Next Quote (N)'>
					<RefreshIcon />
				</ControlButton>
			</div>
		</div>
	);
}
