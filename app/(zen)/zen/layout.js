export const metadata = {
  title: "Zen Mode",
  description:
    "Immersive, distraction-free quote reading experience. Auto-play quotes with beautiful backgrounds and ambient audio. Your personal quote meditation.",
  openGraph: {
    title: "Zen Mode | Wordcy",
    description:
      "Immersive, distraction-free quote reading. Auto-play quotes with beautiful backgrounds.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Zen Mode | Wordcy",
    description:
      "Immersive, distraction-free quote reading. Auto-play quotes with beautiful backgrounds.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ZenLayout({ children }) {
  return children;
}
