/** @type {import('tailwindcss').Config} */
const config = {
	content: ["./pages/**/*.{js,jsx}", "./components/**/*.{js,jsx}", "./app/**/*.{js,jsx}"],
	darkMode: "selector",
	theme: {
		extend: {
			transitionProperty: {
				theme: "background-color, border-color, color, fill, stroke, opacity, box-shadow, transform",
			},
			transitionDuration: {
				theme: "200ms",
			},
			transitionTimingFunction: {
				theme: "cubic-bezier(0.4, 0, 0.2, 1)",
			},
		},
	},
	plugins: [],
};

export default config;
