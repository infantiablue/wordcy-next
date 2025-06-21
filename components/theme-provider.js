"use client";

import { ThemeProvider as NextThemeProvider } from 'next-themes';

export function ThemeProvider({ children }) {
	return (
		<NextThemeProvider
			attribute="class"
			defaultTheme="system"
			enableSystem
			disableTransitionOnChange
			storageKey="wordcy-theme"
		>
			{children}
		</NextThemeProvider>
	);
}
