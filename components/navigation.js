"use client";

import { useAuth } from "@/components/auth-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export default function Navigation() {
	const { user, profile, supabase } = useAuth();
	const pathname = usePathname();
	const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
	const userMenuButtonRef = useRef(null);
	const userMenuRef = useRef(null);

	// Close menus on Escape
	useEffect(() => {
		function onKeyDown(e) {
			if (e.key === 'Escape') {
				setIsUserMenuOpen(false);
				setIsMobileMenuOpen(false);
			}
		}
		if (isUserMenuOpen || isMobileMenuOpen) {
			document.addEventListener('keydown', onKeyDown);
		} else {
			document.removeEventListener('keydown', onKeyDown);
		}
		return () => document.removeEventListener('keydown', onKeyDown);
	}, [isUserMenuOpen, isMobileMenuOpen]);

	useEffect(() => {
		if (!isUserMenuOpen) return;
		const firstItem = userMenuRef.current?.querySelector('[role="menuitem"]');
		firstItem?.focus?.();
	}, [isUserMenuOpen]);

	const handleSignOut = async () => {
		if (supabase) {
			await supabase.auth.signOut();
		}
	};

	const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL;
	const isAdmin = adminEmail && user?.email === adminEmail;

	const baseNavItems = [
		{
			href: "/dashboard",
			label: "Dashboard",
			icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
		},
		{ href: "/explore", label: "Explore", icon: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" },
		{
			href: "/quotes",
			label: "My Quotes",
			icon: "M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z",
		},
		{
			href: "/books",
			label: "My Books",
			icon: "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253",
		},
		{
			href: "/zen",
			label: "Zen",
			icon: "M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z",
		},
	];

	const adminNavItem = {
		href: "/admin",
		label: "Admin",
		icon: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
		isAdmin: true,
	};

	const navItems = isAdmin ? [...baseNavItems, adminNavItem] : baseNavItems;

	const isActive = (href) => {
		if (href === "/dashboard") {
			return pathname === "/dashboard" || pathname === "/";
		}
		return pathname.startsWith(href);
	};

	if (!user) {
		return (
			<nav className='sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-700/50 transition-theme'>
				<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
					<div className='flex justify-between items-center h-16'>
						<div className='flex items-center'>
							<Link href='/' className='flex items-center space-x-3 group'>
								<Image
									src="/logo.png"
									alt="Wordcy Logo"
									width={32}
									height={32}
									priority={true}
									sizes="32px"
									className='rounded-lg transition-transform duration-300 group-hover:scale-105'
								/>
								<span className='text-xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-slate-100 dark:to-slate-300 bg-clip-text text-transparent'>
									Wordcy
								</span>
							</Link>
						</div>
						
						<div className='flex items-center space-x-3'>
							{/* Desktop navigation links - hidden on mobile */}
							<Link
								href='/explore'
								className='hidden sm:flex text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 text-sm font-medium transition-colors duration-200 items-center space-x-2'
							>
								<svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' />
								</svg>
								<span>Explore</span>
							</Link>

							<Link
								href='/authors'
								className='hidden sm:flex text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 text-sm font-medium transition-colors duration-200 items-center space-x-2'
							>
								<svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' />
								</svg>
								<span>Authors</span>
							</Link>

							<Link
								href='/books-browse'
								className='hidden sm:flex text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 text-sm font-medium transition-colors duration-200 items-center space-x-2'
							>
								<svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' />
								</svg>
								<span>Books</span>
							</Link>

							<Link
								href='/zen'
								className='hidden sm:flex text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 text-sm font-medium transition-colors duration-200 items-center space-x-2'
							>
								<svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z' />
								</svg>
								<span>Zen Mode</span>
							</Link>

							<Link
								href='/auth/login'
								className='hidden sm:inline-flex bg-gradient-to-r from-amber-600 to-orange-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:from-amber-700 hover:to-orange-700 transition-all duration-200 shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-105'
							>
								Sign In
							</Link>

							{/* Theme toggle - always visible */}
							<ThemeToggle />

							{/* Mobile hamburger menu button */}
							<button
								onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
								className='sm:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-200'
								aria-label='Open menu'
								aria-expanded={isMobileMenuOpen}
							>
								<svg className='w-6 h-6' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									{isMobileMenuOpen ? (
										<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M6 18L18 6M6 6l12 12' />
									) : (
										<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M4 6h16M4 12h16M4 18h16' />
									)}
								</svg>
							</button>
						</div>
					</div>
				</div>

				{/* Mobile Navigation Menu */}
				{isMobileMenuOpen && (
					<div className='sm:hidden border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900'>
						<div className='px-4 py-3 space-y-1'>
							<Link
								href='/explore'
								onClick={() => setIsMobileMenuOpen(false)}
								className='flex items-center px-3 py-2.5 rounded-lg text-base font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors'
							>
								<svg className='w-5 h-5 mr-3 text-slate-500 dark:text-slate-400' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' />
								</svg>
								Explore
							</Link>

							<Link
								href='/authors'
								onClick={() => setIsMobileMenuOpen(false)}
								className='flex items-center px-3 py-2.5 rounded-lg text-base font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors'
							>
								<svg className='w-5 h-5 mr-3 text-slate-500 dark:text-slate-400' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' />
								</svg>
								Authors
							</Link>

							<Link
								href='/books-browse'
								onClick={() => setIsMobileMenuOpen(false)}
								className='flex items-center px-3 py-2.5 rounded-lg text-base font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors'
							>
								<svg className='w-5 h-5 mr-3 text-slate-500 dark:text-slate-400' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' />
								</svg>
								Books
							</Link>

							<Link
								href='/zen'
								onClick={() => setIsMobileMenuOpen(false)}
								className='flex items-center px-3 py-2.5 rounded-lg text-base font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors'
							>
								<svg className='w-5 h-5 mr-3 text-slate-500 dark:text-slate-400' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z' />
								</svg>
								Zen Mode
							</Link>

							<div className='pt-2 mt-2 border-t border-gray-200 dark:border-gray-700'>
								<Link
									href='/auth/login'
									onClick={() => setIsMobileMenuOpen(false)}
									className='flex items-center justify-center w-full px-4 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg text-base font-medium hover:from-amber-700 hover:to-orange-700 transition-all duration-200 shadow-lg shadow-amber-500/25'
								>
									Sign In
								</Link>
							</div>
						</div>
					</div>
				)}
			</nav>
		);
	}

	return (
		<nav className='sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-700/50 transition-theme'>
			<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
				<div className='flex justify-between items-center h-16'>
					{/* Logo - Larger (40px) to balance with subtitle text */}
					<Link href='/dashboard' className='flex items-center space-x-3 group'>
						<Image
							src="/logo.png"
							alt="Wordcy Logo"
							width={40}
							height={40}
							priority={true}
							sizes="40px"
							className='rounded-lg transition-transform duration-300 group-hover:scale-105'
						/>
						<div className='flex flex-col'>
							<span className='text-xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-slate-100 dark:to-slate-300 bg-clip-text text-transparent'>
								Wordcy
							</span>
							<span className='text-xs text-slate-500 dark:text-slate-400 -mt-1'>Book Quotes</span>
						</div>
					</Link>

					{/* Desktop Navigation */}
					<div className='hidden lg:flex items-center space-x-1'>
						{navItems.map((item) => (
							<Link
								key={item.href}
								href={item.href}
								className={`relative px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 group ${
									item.isAdmin
										? isActive(item.href)
											? "bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400"
											: "text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20"
										: isActive(item.href)
										? "bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300"
										: "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
								}`}
							>
								<div className='flex items-center space-x-2'>
									<svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
										<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d={item.icon} />
									</svg>
									<span>{item.label}</span>
								</div>
								{isActive(item.href) && (
									<div className={`absolute inset-x-0 bottom-0 h-0.5 rounded-full ${item.isAdmin ? "bg-red-500" : "bg-amber-500"}`} />
								)}
							</Link>
						))}
					</div>

					{/* Right Side Actions */}
					<div className='flex items-center space-x-3'>
						{/* Theme Toggle */}
						<ThemeToggle />
						{/* Add Quote Button */}
						<Link
							href='/quotes/new'
							className='hidden sm:inline-flex items-center px-4 py-2 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg hover:from-amber-700 hover:to-orange-700 transition-all duration-200 text-sm font-medium shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-105'
						>
							<svg className='w-4 h-4 mr-2' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
								<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M12 4v16m8-8H4' />
							</svg>
							Add Quote
						</Link>

						{/* User Menu */}
						<div className='relative'>
					<button
						id='user-menu-button'
						ref={userMenuButtonRef}
						onClick={() => {
							setIsUserMenuOpen(!isUserMenuOpen);
							setIsMobileMenuOpen(false);
						}}
						aria-haspopup='menu'
						aria-expanded={isUserMenuOpen}
						aria-controls='user-menu'
						className='flex items-center space-x-2 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-200 cursor-pointer'
					>
								<div className='w-8 h-8 rounded-lg overflow-hidden bg-gradient-to-r from-amber-500 to-orange-500 ring-2 ring-white shadow-lg'>
									{profile?.avatar_url || user.user_metadata?.avatar_url ? (
										<Image
											src={profile?.avatar_url || user.user_metadata?.avatar_url}
											alt='Avatar'
											width={32}
											height={32}
											className='w-full h-full object-cover'
											data-testid='user-avatar'
										/>
									) : (
										<div className='w-full h-full flex items-center justify-center text-white'>
											<svg className='w-4 h-4' fill='currentColor' viewBox='0 0 20 20'>
												<path fillRule='evenodd' d='M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z' clipRule='evenodd' />
											</svg>
										</div>
									)}
								</div>
								<svg className={`w-4 h-4 text-slate-600 dark:text-slate-300 transition-transform duration-200 ${isUserMenuOpen ? 'rotate-180' : ''}`} fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M19 9l-7 7-7-7' />
								</svg>
							</button>

							{/* Dropdown Menu */}
						{isUserMenuOpen && (
							<div
								id='user-menu'
								ref={userMenuRef}
								role='menu'
								aria-labelledby='user-menu-button'
								tabIndex={-1}
								className='absolute right-0 mt-2 w-56 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 py-2 z-50 backdrop-blur-xl transition-theme'
							>
									<div className='px-4 py-3 border-b border-gray-200 dark:border-gray-700'>
										<p className='text-sm font-medium text-slate-900 dark:text-slate-100 truncate'>
											{profile?.username || user.user_metadata?.name || user.user_metadata?.preferred_username || 'User'}
										</p>
										<p className='text-xs text-slate-500 dark:text-slate-400'>Signed in</p>
									</div>

									<Link
										href='/profile'
										role='menuitem'
										tabIndex={0}
										className='flex items-center px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-gray-700 transition-colors cursor-pointer'
										onClick={() => setIsUserMenuOpen(false)}
									>
										<svg className='w-4 h-4 mr-3' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
											<path
												strokeLinecap='round'
												strokeLinejoin='round'
												strokeWidth={2}
												d='M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z'
											/>
										</svg>
										Profile Settings
									</Link>

									{profile?.username && (
										<Link
											href={`/u/${profile.username}`}
											role='menuitem'
											tabIndex={0}
											className='flex items-center px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-gray-700 transition-colors cursor-pointer'
											onClick={() => setIsUserMenuOpen(false)}
										>
											<svg className='w-4 h-4 mr-3' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
												<path
													strokeLinecap='round'
													strokeLinejoin='round'
													strokeWidth={2}
													d='M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
												/>
											</svg>
											Public Profile
										</Link>
									)}

									<button
										onClick={() => {
											handleSignOut();
											setIsUserMenuOpen(false);
										}}
										role='menuitem'
										tabIndex={0}
										className='w-full flex items-center px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer'
									>
										<svg className='w-4 h-4 mr-3' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
											<path
												strokeLinecap='round'
												strokeLinejoin='round'
												strokeWidth={2}
												d='M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1'
											/>
										</svg>
										Sign Out
									</button>
								</div>
							)}
						</div>

						{/* Mobile Menu Button */}
					<button
						aria-controls='mobile-menu'
						aria-expanded={isMobileMenuOpen}
						onClick={() => {
							setIsMobileMenuOpen(!isMobileMenuOpen);
							setIsUserMenuOpen(false);
						}}
						className='lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-200'
					>
							<svg className='w-6 h-6' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
								<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M4 6h16M4 12h16M4 18h16' />
							</svg>
						</button>
					</div>
				</div>

				{/* Mobile Navigation */}
				{isMobileMenuOpen && (
					<div id='mobile-menu' className='lg:hidden border-t border-gray-200 dark:border-gray-700 py-4'>
						<div className='space-y-2'>
							{navItems.map((item) => (
								<Link
									key={item.href}
									href={item.href}
									className={`flex items-center px-4 py-3 rounded-lg text-base font-medium transition-all duration-200 ${
										item.isAdmin
											? isActive(item.href)
												? "bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400"
												: "text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20"
											: isActive(item.href)
											? "bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300"
											: "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
									}`}
									onClick={() => setIsMobileMenuOpen(false)}
								>
									<svg className='w-5 h-5 mr-3' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
										<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d={item.icon} />
									</svg>
									<span>{item.label}</span>
								</Link>
							))}

							<Link
								href='/quotes/new'
								className='flex items-center px-4 py-3 rounded-lg text-base font-medium bg-gradient-to-r from-amber-600 to-orange-600 text-white hover:from-amber-700 hover:to-orange-700 transition-all duration-200 shadow-lg shadow-amber-500/25'
								onClick={() => setIsMobileMenuOpen(false)}
							>
								<svg className='w-5 h-5 mr-3' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M12 4v16m8-8H4' />
								</svg>
								<span>Add Quote</span>
							</Link>
						</div>
					</div>
				)}
			</div>
		</nav>
	);
}
