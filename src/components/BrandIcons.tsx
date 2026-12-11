import type { ReactNode } from "react";
import { hostOf } from "@/lib/utils";

interface BrandMarkSpec {
  bg: string;
  render: (size: number) => ReactNode;
}

const svg = (size: number, children: ReactNode, viewBox = "0 0 24 24") => (
  <svg width={size} height={size} viewBox={viewBox} fill="none" aria-hidden="true">
    {children}
  </svg>
);

const BRAND_MAP: Record<string, BrandMarkSpec> = {
  "mail.google.com": {
    bg: "#ffffff",
    render: (s) =>
      svg(
        s,
        <>
          <path d="M2 7.2V18a1.5 1.5 0 0 0 1.5 1.5H6V11.2l6 4.5 6-4.5v8.3h2.5A1.5 1.5 0 0 0 22 18V7.2a1.8 1.8 0 0 0-2.88-1.44L12 11.1 4.88 5.76A1.8 1.8 0 0 0 2 7.2Z" fill="#EA4335" />
          <path d="M2 7.2V18a1.5 1.5 0 0 0 1.5 1.5H6V11.2L2 8.2V7.2Z" fill="#4285F4" />
          <path d="M22 7.2V18a1.5 1.5 0 0 1-1.5 1.5H18V11.2l4-3V7.2Z" fill="#34A853" />
          <path d="M18 6.6V11.2l4-3V7.2a1.8 1.8 0 0 0-2.88-1.44L18 6.6Z" fill="#FBBC04" />
        </>
      ),
  },
  "drive.google.com": {
    bg: "#ffffff",
    render: (s) =>
      svg(
        s,
        <>
          <path d="M8.8 3.5h6.4L22 15.2h-6.4L8.8 3.5Z" fill="#FBBC04" />
          <path d="M8.8 3.5 2 15.2l3.2 5.3 6.8-11.7-3.2-5.3Z" fill="#34A853" />
          <path d="M5.2 20.5h13.6L22 15.2H8.4l-3.2 5.3Z" fill="#4285F4" />
        </>
      ),
  },
  "calendar.google.com": {
    bg: "#ffffff",
    render: (s) =>
      svg(
        s,
        <>
          <rect x="3" y="4" width="18" height="17" rx="3" fill="#4285F4" />
          <rect x="6" y="8.5" width="12" height="9.5" rx="1.2" fill="#FFFFFF" />
          <path d="M3 16.5h3V21H5.8A2.8 2.8 0 0 1 3 18.2v-1.7Z" fill="#34A853" />
          <path d="M18 16.5h3v1.7a2.8 2.8 0 0 1-2.8 2.8H18v-4.5Z" fill="#EA4335" />
          <path d="M18 4h.2A2.8 2.8 0 0 1 21 6.8v1.7h-3V4Z" fill="#FBBC04" />
          <text x="12" y="15.8" textAnchor="middle" fill="#1A73E8" fontSize="6.8" fontWeight="800" fontFamily="Inter, sans-serif">
            31
          </text>
        </>
      ),
  },
  "docs.google.com": {
    bg: "#ffffff",
    render: (s) =>
      svg(
        s,
        <>
          <path d="M6 2.5h8l5 5V19.5A2 2 0 0 1 17 21.5H6a2 2 0 0 1-2-2V4.5a2 2 0 0 1 2-2Z" fill="#4285F4" />
          <path d="M14 2.5v5h5l-5-5Z" fill="#A1C2FA" />
          <path d="M7.5 11.5h8M7.5 14.5h8M7.5 17.5h5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </>
      ),
  },
  "sheets.google.com": {
    bg: "#ffffff",
    render: (s) =>
      svg(
        s,
        <>
          <path d="M6 2.5h8l5 5V19.5A2 2 0 0 1 17 21.5H6a2 2 0 0 1-2-2V4.5a2 2 0 0 1 2-2Z" fill="#0F9D58" />
          <path d="M14 2.5v5h5l-5-5Z" fill="#87CEAC" />
          <rect x="7.5" y="11" width="8" height="6.5" rx="0.8" stroke="#fff" strokeWidth="1.4" />
          <path d="M11.5 11v6.5M7.5 14.25h8" stroke="#fff" strokeWidth="1.2" />
        </>
      ),
  },
  "meet.google.com": {
    bg: "#ffffff",
    render: (s) =>
      svg(
        s,
        <>
          <rect x="2.5" y="5.5" width="13.5" height="13" rx="2.5" fill="#00897B" />
          <path d="M16 10.2 21.5 6.8v10.4L16 13.8v-3.6Z" fill="#34A853" />
          <path d="M2.5 8a2.5 2.5 0 0 1 2.5-2.5h4.5v5H2.5V8Z" fill="#FBBC04" />
          <path d="M2.5 13.5h7v5H5a2.5 2.5 0 0 1-2.5-2.5v-2.5Z" fill="#4285F4" />
        </>
      ),
  },
  "photos.google.com": {
    bg: "#ffffff",
    render: (s) =>
      svg(
        s,
        <>
          <path d="M12 12V3.5A4.25 4.25 0 0 1 16.25 7.75V12H12Z" fill="#EA4335" />
          <path d="M12 12h8.5a4.25 4.25 0 0 1-4.25 4.25H12V12Z" fill="#FBBC04" />
          <path d="M12 12v8.5A4.25 4.25 0 0 1 7.75 16.25V12H12Z" fill="#34A853" />
          <path d="M12 12H3.5A4.25 4.25 0 0 1 7.75 7.75H12V12Z" fill="#4285F4" />
        </>
      ),
  },
  "maps.google.com": {
    bg: "#ffffff",
    render: (s) =>
      svg(
        s,
        <>
          <path d="M12 2.5a7.2 7.2 0 0 0-7.2 7.2c0 5.1 6.1 11.2 6.8 11.9a.6.6 0 0 0 .8 0c.7-.7 6.8-6.8 6.8-11.9A7.2 7.2 0 0 0 12 2.5Z" fill="#34A853" />
          <path d="M12 2.5a7.2 7.2 0 0 0-7.2 7.2h7.2V2.5Z" fill="#EA4335" />
          <path d="M12 2.5v7.2h7.2A7.2 7.2 0 0 0 12 2.5Z" fill="#4285F4" />
          <circle cx="12" cy="9.7" r="2.8" fill="#ffffff" />
        </>
      ),
  },
  "keep.google.com": {
    bg: "#FBBC04",
    render: (s) =>
      svg(
        s,
        <>
          <path d="M12 4a5.5 5.5 0 0 0-3.3 9.9c.5.4.8 1 .8 1.6v.5h5v-.5c0-.6.3-1.2.8-1.6A5.5 5.5 0 0 0 12 4Z" fill="#fff" />
          <rect x="9.5" y="17.5" width="5" height="2" rx="1" fill="#fff" />
        </>
      ),
  },
  "translate.google.com": {
    bg: "#4285F4",
    render: (s) =>
      svg(
        s,
        <>
          <path d="M4.5 7h8M8.5 5v2M11 7c-.8 2.8-2.8 5.2-5.5 6.8M6 9.5c1.2 1.8 2.8 3.2 4.8 4.2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
          <path d="m13 18.5 3-7.5 3 7.5M14 16.2h4" stroke="#E8F0FE" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ),
  },
  "notion.so": {
    bg: "#ffffff",
    render: (s) =>
      svg(
        s,
        <>
          <rect x="3" y="3" width="18" height="18" rx="3.2" stroke="#111111" strokeWidth="1.8" fill="#ffffff" />
          <path d="M7.8 16.5V7.5h1.9l4.8 6.3V7.5h1.7v9h-1.8l-4.9-6.4v6.4H7.8Z" fill="#111111" />
        </>
      ),
  },
  "github.com": {
    bg: "#161b22",
    render: (s) =>
      svg(
        s,
        <path
          fill="#ffffff"
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2.2a9.8 9.8 0 0 0-3.1 19.1c.5.1.7-.2.7-.5v-1.7c-2.7.6-3.3-1.3-3.3-1.3-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.2-4.5-1.1-4.5-4.9 0-1.1.4-2 1-2.7-.1-.2-.4-1.2.1-2.6 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.6.6.7 1 1.6 1 2.7 0 3.8-2.3 4.7-4.5 4.9.4.3.7.9.7 1.8v2.7c0 .3.2.6.7.5A9.8 9.8 0 0 0 12 2.2Z"
        />
      ),
  },
  "figma.com": {
    bg: "#1e1e1e",
    render: (s) =>
      svg(
        s,
        <>
          <path d="M9 21a3 3 0 0 0 3-3v-3H9a3 3 0 1 0 0 6Z" fill="#0ACF83" />
          <path d="M6 12a3 3 0 0 1 3-3h3v6H9a3 3 0 0 1-3-3Z" fill="#A259FF" />
          <path d="M6 6a3 3 0 0 1 3-3h3v6H9a3 3 0 0 1-3-3Z" fill="#F24E1E" />
          <path d="M12 3h3a3 3 0 1 1 0 6h-3V3Z" fill="#FF7262" />
          <circle cx="15" cy="12" r="3" fill="#1ABCFE" />
        </>
      ),
  },
  "linear.app": {
    bg: "linear-gradient(135deg,#5E6AD2,#3E47B5)",
    render: (s) =>
      svg(
        s,
        <>
          <circle cx="12" cy="12" r="8.2" stroke="#fff" strokeWidth="1.6" />
          <path d="M5.4 13.8 10.2 18.6M4.7 10.4l8.9 8.9M6.2 7.2l10.6 10.6" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
        </>
      ),
  },
  "youtube.com": {
    bg: "#FF0000",
    render: (s) =>
      svg(
        s,
        <path d="m9.6 7.8 6.8 4.2-6.8 4.2V7.8Z" fill="#ffffff" />
      ),
  },
  "x.com": {
    bg: "#0f1419",
    render: (s) =>
      svg(
        s,
        <path
          d="M17.5 4h2.5l-5.5 6.3L21 20h-5.1l-4-5.2L7.3 20H4.8l5.9-6.7L4.5 4h5.2l3.6 4.8L17.5 4Zm-.9 14.5h1.4L8.9 5.4H7.4l9.2 13.1Z"
          fill="#ffffff"
        />
      ),
  },
  "instagram.com": {
    bg: "linear-gradient(135deg,#f09433,#e6683c 28%,#dc2743 56%,#cc2366 78%,#bc1888)",
    render: (s) =>
      svg(
        s,
        <>
          <rect x="4" y="4" width="16" height="16" rx="4.5" stroke="#fff" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="3.6" stroke="#fff" strokeWidth="1.8" />
          <circle cx="16.8" cy="7.2" r="1" fill="#fff" />
        </>
      ),
  },
  "linkedin.com": {
    bg: "#0A66C2",
    render: (s) =>
      svg(
        s,
        <>
          <rect x="5.2" y="9.5" width="2.8" height="9" rx=".5" fill="#fff" />
          <circle cx="6.6" cy="6.6" r="1.6" fill="#fff" />
          <path d="M10.5 9.5h2.7v1.3c.5-.9 1.5-1.5 2.8-1.5 2.2 0 3.2 1.4 3.2 3.8v5.4h-2.8v-4.8c0-1.3-.5-2-1.5-2s-1.7.8-1.7 2v4.8h-2.7v-9Z" fill="#fff" />
        </>
      ),
  },
  "reddit.com": {
    bg: "#FF4500",
    render: (s) =>
      svg(
        s,
        <>
          <circle cx="12" cy="13.2" r="5.8" fill="#fff" />
          <circle cx="9.8" cy="12.5" r="1" fill="#FF4500" />
          <circle cx="14.2" cy="12.5" r="1" fill="#FF4500" />
          <path d="M9.7 15.2c1.4 1.1 3.2 1.1 4.6 0" stroke="#FF4500" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="6.5" cy="11.5" r="1.5" fill="#fff" />
          <circle cx="17.5" cy="11.5" r="1.5" fill="#fff" />
          <path d="m12 7.4.9-3 2.6.6" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
        </>
      ),
  },
  "discord.com": {
    bg: "#5865F2",
    render: (s) =>
      svg(
        s,
        <>
          <path
            d="M18.6 7.2a13 13 0 0 0-3.2-1l-.2.4a11.8 11.8 0 0 0-6.4 0l-.2-.4a13 13 0 0 0-3.2 1C3.5 10.1 3 13 3.2 15.8a13.2 13.2 0 0 0 4 2l.8-1.3c-.4-.2-.8-.4-1.2-.6l.3-.2a9.3 9.3 0 0 0 9.8 0l.3.2c-.4.2-.8.4-1.2.6l.8 1.3a13.2 13.2 0 0 0 4-2c.3-3.2-.5-6.1-2.2-8.6Z"
            fill="#fff"
          />
          <circle cx="9.3" cy="13" r="1.4" fill="#5865F2" />
          <circle cx="14.7" cy="13" r="1.4" fill="#5865F2" />
        </>
      ),
  },
  "chatgpt.com": {
    bg: "#10A37F",
    render: (s) =>
      svg(
        s,
        <>
          <circle cx="12" cy="12" r="7.5" stroke="#fff" strokeWidth="1.5" strokeDasharray="3.2 1.8" />
          <polygon points="12,7 16.3,9.5 16.3,14.5 12,17 7.7,14.5 7.7,9.5" stroke="#fff" strokeWidth="1.5" fill="none" />
        </>
      ),
  },
  "claude.ai": {
    bg: "linear-gradient(135deg,#D97757,#B85435)",
    render: (s) =>
      svg(
        s,
        <path
          d="M12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3 6.3 17.7"
          stroke="#fff"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      ),
  },
  "gemini.google.com": {
    bg: "linear-gradient(135deg,#4285F4,#8E54E9)",
    render: (s) =>
      svg(
        s,
        <path
          d="M12 3c.6 5.2 3.8 8.4 9 9-5.2.6-8.4 3.8-9 9-.6-5.2-3.8-8.4-9-9 5.2-.6 8.4-3.8 9-9Z"
          fill="#ffffff"
        />
      ),
  },
  "perplexity.ai": {
    bg: "#111C22",
    render: (s) =>
      svg(
        s,
        <path
          d="M12 3.5v17M7 5.5 12 10.5 17 5.5M6 10.5h12v7l-6-4-6 4v-7Z"
          stroke="#20B8CD"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      ),
  },
  "react.dev": {
    bg: "#20232A",
    render: (s) =>
      svg(
        s,
        <>
          <circle cx="12" cy="12" r="1.9" fill="#61DAFB" />
          <ellipse cx="12" cy="12" rx="8.2" ry="3.2" stroke="#61DAFB" strokeWidth="1.3" />
          <ellipse cx="12" cy="12" rx="8.2" ry="3.2" stroke="#61DAFB" strokeWidth="1.3" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="8.2" ry="3.2" stroke="#61DAFB" strokeWidth="1.3" transform="rotate(120 12 12)" />
        </>
      ),
  },
  "dribbble.com": {
    bg: "#EA4C89",
    render: (s) =>
      svg(
        s,
        <>
          <circle cx="12" cy="12" r="8" stroke="#fff" strokeWidth="1.5" />
          <path d="M8.5 4.9c2.8 4 5.2 8.8 6.4 14.3M4.5 10.7c5.4.1 10.3-1.2 14.1-3.4M6.3 17.5c3.4-4 8.2-5.6 13.6-4.2" stroke="#fff" strokeWidth="1.4" />
        </>
      ),
  },
  "developer.mozilla.org": {
    bg: "#15141A",
    render: (s) =>
      svg(
        s,
        <path d="M5 17V7h2.4l2.8 5.2L13 7h2.4v10h-2v-6.2l-2.4 4.3h-1.6L7 10.8V17H5Zm12.2 0v-2.2H19V17h-1.8Z" fill="#8CB4FF" />
      ),
  },
};

export function findBrandMark(url?: string): BrandMarkSpec | null {
  if (!url) return null;
  const host = hostOf(url).toLowerCase();
  return BRAND_MAP[host] ?? null;
}
