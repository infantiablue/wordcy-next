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
		{ href: "/profile", label: "Profile", icon: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" },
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
			<nav className='sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-slate-200/50 dark:border-gray-700/50 transition-theme'>
				<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
					<div className='flex justify-between items-center h-16'>
						<div className='flex items-center'>
							<Link href='/' className='flex items-center space-x-3 group'>
								<div className='relative'>
									<div className='w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/25 group-hover:shadow-blue-500/40 transition-all duration-300'>
										<svg className='w-4 h-4 text-white' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
											<path
												strokeLinecap='round'
												strokeLinejoin='round'
												strokeWidth={2}
												d='M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z'
											/>
										</svg>
									</div>
									<div className='absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg blur opacity-30 group-hover:opacity-50 transition duration-300'></div>
								</div>
								<span className='text-xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-slate-100 dark:to-slate-300 bg-clip-text text-transparent'>
									Wordcy
								</span>
							</Link>
						</div>
						
						<div className='flex items-center space-x-6'>
							<Link
								href='/explore'
								className='text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 text-sm font-medium transition-colors duration-200 flex items-center space-x-2'
							>
								<svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' />
								</svg>
								<span>Explore</span>
							</Link>

							<Link
								href='/auth/login'
								className='bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:from-blue-700 hover:to-purple-700 transition-all duration-200 shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-105'
							>
								Sign In
							</Link>

							<Link
								href='/zen'
								title='Zen Mode - Immersive Quote Reading'
								className='p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all duration-200'
							>
								<svg className='w-5 h-5' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z' />
								</svg>
							</Link>

							<ThemeToggle />
						</div>
					</div>
				</div>
			</nav>
		);
	}

	return (
		<nav className='sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-slate-200/50 dark:border-gray-700/50 transition-theme'>
			<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
				<div className='flex justify-between items-center h-16'>
					{/* Logo */}
					<Link href='/dashboard' className='flex items-center space-x-3 group'>
						<div className='relative'>
							<div className='w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25 group-hover:shadow-blue-500/40 transition-all duration-300'>
								<svg className='w-6 h-6 text-white' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path
										strokeLinecap='round'
										strokeLinejoin='round'
										strokeWidth={2}
										d='M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z'
									/>
								</svg>
							</div>
							<div className='absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl blur opacity-30 group-hover:opacity-50 transition duration-300'></div>
						</div>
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
										? "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400"
										: "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
								}`}
							>
								<div className='flex items-center space-x-2'>
									<svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
										<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d={item.icon} />
									</svg>
									<span>{item.label}</span>
									{item.isAdmin && <span className='ml-1 px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full font-medium'>ADMIN</span>}
								</div>
								{isActive(item.href) && (
									<div className={`absolute inset-x-0 bottom-0 h-0.5 rounded-full ${item.isAdmin ? "bg-red-500" : "bg-blue-500"}`} />
								)}
							</Link>
						))}
					</div>

					{/* Right Side Actions */}
					<div className='flex items-center space-x-3'>
						{/* Zen Mode */}
						<Link
							href='/zen'
							title='Zen Mode - Immersive Quote Reading'
							className='p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all duration-200'
						>
							<svg className='w-5 h-5' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
								<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z' />
							</svg>
						</Link>
						{/* Theme Toggle */}
						<ThemeToggle />
						{/* Add Quote Button */}
						<Link
							href='/quotes/new'
							className='hidden sm:inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 text-sm font-medium shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-105'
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
						className='flex items-center space-x-2 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-200'
					>
								<div className='w-8 h-8 rounded-lg overflow-hidden bg-gradient-to-r from-blue-600 to-purple-600 ring-2 ring-white shadow-lg'>
									{profile?.avatar_url || user.user_metadata?.avatar_url ? (
										<Image
											src={profile?.avatar_url || user.user_metadata?.avatar_url}
											alt='Avatar'
											width={32}
											height={32}
											className='w-full h-full object-cover'
										/>
									) : (
										<div className='w-full h-full flex items-center justify-center text-white'>
											<svg className='w-4 h-4' fill='currentColor' viewBox='0 0 20 20'>
												<path fillRule='evenodd' d='M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z' clipRule='evenodd' />
											</svg>
										</div>
									)}
								</div>
								<svg className='w-4 h-4 text-slate-600 dark:text-slate-300' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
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
								className='absolute right-0 mt-2 w-56 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-slate-200 dark:border-gray-700 py-2 z-50 backdrop-blur-xl transition-theme'
							>
									<div className='px-4 py-3 border-b border-slate-200 dark:border-gray-700'>
										<p className='text-sm font-medium text-slate-900 dark:text-slate-100 truncate'>{user.email}</p>
										<p className='text-xs text-slate-500 dark:text-slate-400'>Signed in</p>
									</div>

									<Link
										href='/profile'
										role='menuitem'
										tabIndex={0}
										className='flex items-center px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-gray-700 transition-colors'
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

									<button
										onClick={() => {
											handleSignOut();
											setIsUserMenuOpen(false);
										}}
										role='menuitem'
										tabIndex={0}
										className='w-full flex items-center px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors'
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
					<div id='mobile-menu' className='lg:hidden border-t border-slate-200 dark:border-gray-700 py-4'>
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
											? "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400"
											: "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
									}`}
									onClick={() => setIsMobileMenuOpen(false)}
								>
									<svg className='w-5 h-5 mr-3' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
										<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d={item.icon} />
									</svg>
									<span>{item.label}</span>
									{item.isAdmin && <span className='ml-auto px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full font-medium'>ADMIN</span>}
								</Link>
							))}

							<Link
								href='/quotes/new'
								className='flex items-center px-4 py-3 rounded-lg text-base font-medium bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 transition-all duration-200 shadow-lg shadow-blue-500/25'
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
