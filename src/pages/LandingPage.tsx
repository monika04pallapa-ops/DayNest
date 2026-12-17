import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  BookOpen,
  CalendarDays,
  Check,
  CheckSquare,
  Compass,
  Flame,
  GraduationCap,
  Heart,
  Menu,
  Sparkles,
  Sprout,
  X,
} from 'lucide-react';
import { DayNestLogo } from '../components/Logo';

function CapybaraSticker({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Cute capybara sticker with a tiny yuzu orange on its head"
    >
      {/* Die-cut sticker border */}
      <g filter="url(#capyStickerShadow)">
        {/* White sticker outline shape */}
        <path
          d="M27 56C24 41 33 27 49 24C52 17 59 13 66 15C73 16 77 21 79 26C91 31 99 44 98 61C97 79 86 92 67 94C49 96 31 91 25 76C23 69 25 62 27 56Z"
          fill="#FFFDF9"
          stroke="#FFFDF9"
          strokeWidth="12"
          strokeLinejoin="round"
        />
        {/* Tiny ear back */}
        <ellipse cx="42" cy="31" rx="7.5" ry="9" transform="rotate(-18 42 31)" fill="#B5835A" stroke="#5D4230" strokeWidth="2.5" />
        {/* Chubby body & head */}
        <path
          d="M27 63C27 42 40 28 60 28C81 28 94 42 94 63C94 82 81 91 60 91C39 91 27 82 27 63Z"
          fill="#D4A373"
          stroke="#5D4230"
          strokeWidth="2.6"
        />
        {/* Cozy belly patch */}
        <ellipse cx="62" cy="74" rx="22" ry="13" fill="#E9C8A6" />
        {/* Front ear */}
        <ellipse cx="75" cy="32" rx="7" ry="8.5" transform="rotate(18 75 32)" fill="#C69363" stroke="#5D4230" strokeWidth="2.5" />
        <ellipse cx="75" cy="33" rx="3.3" ry="4.5" transform="rotate(18 75 33)" fill="#F3B8C2" />
        {/* Snout */}
        <ellipse cx="55" cy="57" rx="14" ry="10.5" fill="#E7C29E" stroke="#5D4230" strokeWidth="2.2" />
        {/* Peaceful happy eyes */}
        <path d="M40 46C42 43.5 45.5 43.5 47.5 46" stroke="#5D4230" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M64 46C66 43.5 69.5 43.5 71.5 46" stroke="#5D4230" strokeWidth="2.6" strokeLinecap="round" />
        {/* Nose & :3 mouth */}
        <ellipse cx="55" cy="54" rx="3.4" ry="2.2" fill="#5D4230" />
        <path d="M55 56.2V59.5M51 60C52.5 62 54.5 61.5 55 59.5C55.5 61.5 57.5 62 59 60" stroke="#5D4230" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {/* Rosy cheeks */}
        <ellipse cx="37" cy="55" rx="5.2" ry="3.4" fill="#F8A8B8" opacity="0.85" />
        <ellipse cx="74" cy="55" rx="5.2" ry="3.4" fill="#F8A8B8" opacity="0.85" />
        {/* Tiny paws */}
        <ellipse cx="47" cy="83" rx="5.5" ry="4" fill="#C69363" stroke="#5D4230" strokeWidth="2.2" />
        <ellipse cx="73" cy="83" rx="5.5" ry="4" fill="#C69363" stroke="#5D4230" strokeWidth="2.2" />
        {/* Tiny yuzu citrus perched on head */}
        <circle cx="59" cy="21" r="8.5" fill="#FFB347" stroke="#5D4230" strokeWidth="2.3" />
        <ellipse cx="64" cy="12" rx="4.8" ry="2.6" transform="rotate(-25 64 12)" fill="#7EC488" stroke="#5D4230" strokeWidth="1.8" />
        <circle cx="56.5" cy="18.5" r="1.5" fill="#FFE6B3" />
      </g>
      <defs>
        <filter id="capyStickerShadow" x="4" y="2" width="112" height="108" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#6E5644" floodOpacity="0.14" />
        </filter>
      </defs>
    </svg>
  );
}

function CatSticker({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 116 108"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Cute cozy cat sticker"
    >
      <g filter="url(#catStickerShadow)">
        {/* White die-cut sticker outline */}
        <path
          d="M28 36L29 19L44 28C52 25 63 25 71 28L86 19L87 36C94 46 95 62 91 74C86 87 72 93 58 93C44 93 30 87 25 74C21 62 22 46 28 36Z"
          fill="#FFFDF9"
          stroke="#FFFDF9"
          strokeWidth="12"
          strokeLinejoin="round"
        />
        {/* Curled tail */}
        <path
          d="M84 74C96 72 100 60 93 53C89 49 84 53 86 58"
          stroke="#F4C7A1"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M84 74C96 72 100 60 93 53C89 49 84 53 86 58"
          stroke="#5D4230"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Body + head silhouette */}
        <path
          d="M31 39L32 22L47 32C54 29.5 62 29.5 69 32L84 22L85 39C90 48 90 65 86 75C81 85 70 89 58 89C46 89 35 85 30 75C26 65 26 48 31 39Z"
          fill="#FFF5E6"
          stroke="#5D4230"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        {/* Peach calico ear/forehead patch */}
        <path d="M32 23L46 32C41 36 36 40 31 41L32 23Z" fill="#F6B89E" />
        <path d="M84 23L70 32C75 36 80 40 85 41L84 23Z" fill="#D9C8F7" />
        {/* Inner pink ears */}
        <path d="M35 28L43 33L36 37Z" fill="#F9B5C4" />
        <path d="M81 28L73 33L80 37Z" fill="#F9B5C4" />
        {/* Eyes */}
        <circle cx="46" cy="50" r="3.4" fill="#5D4230" />
        <circle cx="70" cy="50" r="3.4" fill="#5D4230" />
        <circle cx="44.8" cy="48.8" r="1.1" fill="#FFFFFF" />
        <circle cx="68.8" cy="48.8" r="1.1" fill="#FFFFFF" />
        {/* Tiny pink nose & mouth */}
        <polygon points="58,55 55.3,52 60.7,52" fill="#F08CA2" />
        <path d="M53.5 57C55 59 57.2 58.5 58 56.5C58.8 58.5 61 59 62.5 57" stroke="#5D4230" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {/* Blush cheeks */}
        <ellipse cx="38" cy="56" rx="5" ry="3.2" fill="#F9B5C4" opacity="0.85" />
        <ellipse cx="78" cy="56" rx="5" ry="3.2" fill="#F9B5C4" opacity="0.85" />
        {/* Whiskers */}
        <path d="M27 52H34M26 57H34M82 52H89M82 57H90" stroke="#8C6D58" strokeWidth="1.7" strokeLinecap="round" />
        {/* Little lavender collar + heart charm */}
        <path d="M40 69C49 73 67 73 76 69" stroke="#B79CED" strokeWidth="4" strokeLinecap="round" />
        <circle cx="58" cy="74" r="3.5" fill="#FCD34D" stroke="#5D4230" strokeWidth="1.6" />
        {/* Front paws */}
        <ellipse cx="47" cy="84" rx="6" ry="4.5" fill="#FFFDF9" stroke="#5D4230" strokeWidth="2.2" />
        <ellipse cx="69" cy="84" rx="6" ry="4.5" fill="#FFFDF9" stroke="#5D4230" strokeWidth="2.2" />
      </g>
      <defs>
        <filter id="catStickerShadow" x="5" y="4" width="108" height="102" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#6E5644" floodOpacity="0.14" />
        </filter>
      </defs>
    </svg>
  );
}

function TinySparkle({ className = '', color = '#B79CED' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7L12 2Z"
        fill={color}
      />
    </svg>
  );
}

function TinyDaisy({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="7" r="4.5" fill="#FFFDF9" stroke="#EEDFD0" strokeWidth="1" />
      <circle cx="25" cy="16" r="4.5" fill="#FFFDF9" stroke="#EEDFD0" strokeWidth="1" />
      <circle cx="16" cy="25" r="4.5" fill="#FFFDF9" stroke="#EEDFD0" strokeWidth="1" />
      <circle cx="7" cy="16" r="4.5" fill="#FFFDF9" stroke="#EEDFD0" strokeWidth="1" />
      <circle cx="10" cy="10" r="4" fill="#FFE6EF" />
      <circle cx="22" cy="10" r="4" fill="#FFE6EF" />
      <circle cx="10" cy="22" r="4" fill="#FFE6EF" />
      <circle cx="22" cy="22" r="4" fill="#FFE6EF" />
      <circle cx="16" cy="16" r="4.5" fill="#FCD34D" />
    </svg>
  );
}

const FEATURES = [
  {
    title: 'Tasks',
    description: 'Organize your daily to-dos.',
    icon: CheckSquare,
    cardBg: '#F4EEFF',
    border: '#DFD2FA',
    iconBg: '#E6D9FF',
    iconColor: '#6D48C7',
    badge: 'gentle focus',
  },
  {
    title: 'Notes',
    description: 'Keep your thoughts in one place.',
    icon: BookOpen,
    cardBg: '#FFF0F5',
    border: '#FAD6E3',
    iconBg: '#FFE0EB',
    iconColor: '#C44D7D',
    badge: 'autosaved',
  },
  {
    title: 'Calendar',
    description: 'Plan your days.',
    icon: CalendarDays,
    cardBg: '#FFF4E8',
    border: '#F9DFC2',
    iconBg: '#FFE8D0',
    iconColor: '#B86A2E',
    badge: 'day · week · month',
  },
  {
    title: 'Roadmaps',
    description: 'Turn big dreams into small steps.',
    icon: Compass,
    cardBg: '#EAF6EE',
    border: '#CAE6D3',
    iconBg: '#D8EEDF',
    iconColor: '#3B7A57',
    badge: 'milestones',
  },
  {
    title: 'Habits',
    description: 'Build little habits every day.',
    icon: Sprout,
    cardBg: '#EDF7F2',
    border: '#CEE7D9',
    iconBg: '#DCF0E5',
    iconColor: '#417B5A',
    badge: 'daily streaks',
  },
  {
    title: 'Reminders',
    description: 'Never forget important things.',
    icon: BellRing,
    cardBg: '#FFF3E6',
    border: '#F8DDC0',
    iconBg: '#FFE6CC',
    iconColor: '#AE6328',
    badge: 'friendly nudges',
  },
  {
    title: 'AI Companions',
    description: 'Get help, guidance and motivation.',
    icon: Sparkles,
    cardBg: '#F3EEFF',
    border: '#DCD0FB',
    iconBg: '#E5DAFF',
    iconColor: '#724AD1',
    badge: '2 cozy companions',
  },
  {
    title: 'Learning',
    description: 'Track your personal growth.',
    icon: GraduationCap,
    cardBg: '#FFF1F6',
    border: '#F7D7E4',
    iconBg: '#FFE2ED',
    iconColor: '#B84A76',
    badge: 'at your pace',
  },
];

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pastelThemeVars = {
    '--accent': '#8564E0',
    '--accent-hover': '#7251CF',
    '--accent-fg': '#FFFFFF',
    '--text-primary': '#4A372A',
    '--text-muted': '#8C7362',
  } as React.CSSProperties;

  return (
    <div
      id="top"
      style={pastelThemeVars}
      className="min-h-screen w-full overflow-x-hidden bg-[#FFFCF7] text-[#4A372A]"
    >
      {/* Soft pastel ambient blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-0" aria-hidden="true">
        <div className="absolute -top-24 -left-20 h-72 w-72 rounded-full bg-[#EDE7FF]/70 blur-3xl" />
        <div className="absolute top-36 -right-16 h-80 w-80 rounded-full bg-[#FFE6EF]/65 blur-3xl" />
        <div className="absolute bottom-10 left-1/4 h-72 w-72 rounded-full bg-[#E4F2E7]/65 blur-3xl" />
        <div className="absolute top-2/3 right-1/4 h-64 w-64 rounded-full bg-[#FFEEDD]/60 blur-3xl" />
      </div>

      {/* Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#EFE3D4]/90 bg-[#FFFCF7]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <a href="#top" className="focus:outline-none">
            <DayNestLogo size="md" showTagline={false} />
          </a>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
            <a
              href="#top"
              className="text-sm font-semibold text-[#6E5644] transition-colors hover:text-[#7251CF]"
            >
              Home
            </a>
            <a
              href="#features"
              className="text-sm font-semibold text-[#6E5644] transition-colors hover:text-[#7251CF]"
            >
              Features
            </a>
            <a
              href="#about"
              className="text-sm font-semibold text-[#6E5644] transition-colors hover:text-[#7251CF]"
            >
              About
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              to="/login"
              className="rounded-full border border-[#DFD0BE] bg-[#FFF8F0] px-4 py-2 text-sm font-semibold text-[#5C4435] transition-all hover:-translate-y-0.5 hover:border-[#CBB49A] hover:bg-[#FFF2E2]"
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#8564E0] px-5 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#7251CF]"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-xl border border-[#EFE3D4] bg-[#FFF8F0] p-2 text-[#5C4435] md:hidden"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="border-t border-[#EFE3D4] bg-[#FFFCF7] px-4 py-4 md:hidden animate-fade-in">
            <div className="flex flex-col gap-3">
              <a
                href="#top"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-semibold text-[#5C4435] hover:bg-[#F4EEFF]"
              >
                Home
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-semibold text-[#5C4435] hover:bg-[#FFEFF5]"
              >
                Features
              </a>
              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-sm font-semibold text-[#5C4435] hover:bg-[#EAF6EE]"
              >
                About
              </a>
              <div className="mt-1 grid grid-cols-2 gap-2.5 pt-2 border-t border-[#EFE3D4]">
                <Link
                  to="/login"
                  className="flex items-center justify-center rounded-full border border-[#DFD0BE] bg-[#FFF8F0] py-2.5 text-sm font-semibold text-[#5C4435]"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="flex items-center justify-center rounded-full bg-[#8564E0] py-2.5 text-sm font-semibold text-white shadow-sm"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14 sm:pb-20 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Hero Left Copy */}
            <div className="relative text-center lg:col-span-7 lg:text-left">
              {/* Tagline pill + tiny sparkles */}
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E5D9FF] bg-[#F5F0FF] px-4 py-1.5 text-xs font-bold tracking-wide text-[#6D48C7] shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-[#8564E0]" />
                <span>Your days. Your space. Your growth.</span>
                <Heart className="h-3.5 w-3.5 fill-[#F48FB1] text-[#F48FB1]" />
              </div>

              {/* Heading + Cute Capybara Sticker */}
              <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:items-end lg:justify-start justify-center">
                <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#463226] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.12]">
                  Your little corner{' '}
                  <span className="relative inline-block text-[#7B59D6]">
                    of the world.
                    <span
                      className="absolute -bottom-1 left-0 right-0 h-2.5 rounded-full bg-[#FFE6EF]/90 -z-10"
                      aria-hidden="true"
                    />
                  </span>
                </h1>
                <div className="shrink-0 transition-transform duration-300 hover:-rotate-3 hover:scale-105">
                  <CapybaraSticker className="h-24 w-24 sm:h-28 sm:w-28 drop-shadow-sm" />
                </div>
              </div>

              <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#705848] sm:text-lg lg:mx-0">
                Make space for your goals, organize your days, collect your thoughts, and grow at
                your own pace.
              </p>

              {/* CTA Buttons */}
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5 lg:justify-start">
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-2 rounded-full bg-[#8564E0] px-7 py-3.5 text-sm font-bold text-white shadow-md shadow-[#8564E0]/20 transition-all hover:-translate-y-0.5 hover:bg-[#7251CF]"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-full border border-[#DFCDBA] bg-[#FFF9F2] px-7 py-3.5 text-sm font-bold text-[#5A4233] shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#C8B198] hover:bg-[#FFF2E3]"
                >
                  Sign In
                </Link>
              </div>

              {/* Gentle cozy highlights */}
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-[#7F6655] lg:justify-start">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE0D2] bg-white/85 px-3 py-1">
                  <span className="h-2 w-2 rounded-full bg-[#A5D6B7]" />
                  Tasks, notes & calendar synced
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE0D2] bg-white/85 px-3 py-1">
                  <span className="h-2 w-2 rounded-full bg-[#C3B1F2]" />
                  AI study & motivation friends
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE0D2] bg-white/85 px-3 py-1">
                  <span className="h-2 w-2 rounded-full bg-[#F8BBD0]" />
                  Cozy pastel & dark themes
                </span>
              </div>
            </div>

            {/* Hero Right Cozy Journal Card + Cute Cat Sticker */}
            <div className="relative mx-auto w-full max-w-md lg:col-span-5">
              {/* Tiny decorative sparkles / flowers */}
              <TinySparkle className="absolute -top-4 left-6 h-5 w-5 opacity-85" color="#B79CED" />
              <TinyDaisy className="absolute -top-3 right-12 h-7 w-7 opacity-90" />
              <TinySparkle className="absolute -bottom-4 left-10 h-4 w-4 opacity-80" color="#F48FB1" />

              <div className="relative rounded-[2rem] border-2 border-[#EFE2D2] bg-[#FFFDF9] p-6 shadow-xl shadow-[#6E5644]/10">
                {/* Cat sticker resting near top-right corner of the card */}
                <div className="absolute -top-9 -right-3 sm:-right-6 transition-transform duration-300 hover:rotate-3 hover:scale-105">
                  <CatSticker className="h-22 w-22 sm:h-24 sm:w-24" />
                </div>

                <div className="flex items-center justify-between pr-16">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE6EF] px-2.5 py-0.5 text-[11px] font-bold text-[#B84A76]">
                      <Heart className="h-3 w-3 fill-[#F07EA3] text-[#F07EA3]" />
                      Today&apos;s Cozy Plan
                    </span>
                    <h2 className="font-display mt-2 text-lg font-extrabold text-[#463226]">
                      Morning Desk &amp; Focus
                    </h2>
                  </div>
                </div>

                {/* Mini Checklist */}
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center gap-3 rounded-2xl border border-[#DDF0E3] bg-[#EFFAF2] px-3.5 py-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-[#6BB588] text-white">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-sm font-medium text-[#3C664C] line-through decoration-[#6BB588]/70">
                      Morning tea &amp; 15m gentle reading
                    </span>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl border border-[#E5DCFA] bg-[#F6F2FF] px-3.5 py-2.5">
                    <span className="h-5 w-5 shrink-0 rounded-lg border-2 border-[#9D82E6] bg-white" />
                    <span className="text-sm font-semibold text-[#4A372A]">
                      Finish Chapter 3 Python notes
                    </span>
                    <span className="ml-auto rounded-full bg-[#EAE0FF] px-2 py-0.5 text-[10px] font-bold text-[#6D48C7]">
                      10:30 AM
                    </span>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl border border-[#FCE1C8] bg-[#FFF5EB] px-3.5 py-2.5">
                    <span className="h-5 w-5 shrink-0 rounded-lg border-2 border-[#E39D65] bg-white" />
                    <span className="text-sm font-semibold text-[#4A372A]">
                      Drink water &amp; evening stretch
                    </span>
                  </div>
                </div>

                {/* Cozy habit & companion mini strip */}
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-[#DFEDDF] bg-[#F2FAF4] p-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#3D7453]">
                      <Flame className="h-3.5 w-3.5 text-[#E58D47]" />
                      6-day streak
                    </div>
                    <p className="mt-1 text-[11px] text-[#6E6054]">Keep growing gently</p>
                  </div>
                  <div className="rounded-2xl border border-[#F7D7E3] bg-[#FFF2F6] p-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#B84A76]">
                      <Sparkles className="h-3.5 w-3.5 text-[#D86A95]" />
                      Motivation Chat
                    </div>
                    <p className="mt-1 text-[11px] text-[#6E6054]">&ldquo;You&apos;ve got this today!&rdquo;</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE7D5] bg-[#EDF8F1] px-3.5 py-1 text-xs font-bold text-[#3C7453]">
              <Sprout className="h-3.5 w-3.5" />
              Everything in one calm space
            </span>
            <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#463226] sm:text-4xl">
              Gentle tools for every part of your day
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#7A6150] sm:text-base">
              Keep your mind clear and your goals within reach without feeling overwhelmed.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  style={{
                    backgroundColor: feature.cardBg,
                    borderColor: feature.border,
                  }}
                  className="group relative flex flex-col justify-between rounded-3xl border p-5 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div
                        style={{
                          backgroundColor: feature.iconBg,
                          color: feature.iconColor,
                        }}
                        className="flex h-11 w-11 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105"
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span
                        style={{ color: feature.iconColor }}
                        className="rounded-full bg-white/75 px-2.5 py-0.5 text-[11px] font-bold"
                      >
                        {feature.badge}
                      </span>
                    </div>
                    <h3 className="font-display mt-4 text-lg font-extrabold text-[#463226]">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#6E5644]">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Cozy Motivational / About Section */}
        <section id="about" className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[2.25rem] border-2 border-[#EFE2D2] bg-gradient-to-br from-[#F7F1FF] via-[#FFF9F2] to-[#FFF0F6] p-7 shadow-lg shadow-[#6E5644]/8 sm:p-10">
            <TinySparkle className="absolute top-5 right-7 h-5 w-5 opacity-75" color="#E598B5" />
            <TinyDaisy className="absolute bottom-5 left-6 h-7 w-7 opacity-80" />

            <div className="flex flex-col items-center gap-7 text-center md:flex-row md:text-left">
              <div className="flex shrink-0 items-center justify-center gap-2 rounded-3xl border border-[#EFE2D2] bg-[#FFFDF9]/90 p-4 shadow-xs">
                <CapybaraSticker className="h-24 w-24" />
                <CatSticker className="h-20 w-20 -ml-3" />
              </div>

              <div className="flex-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE6EF] px-3 py-1 text-xs font-bold text-[#B84A76]">
                  <Heart className="h-3.5 w-3.5 fill-[#F07EA3] text-[#F07EA3]" />
                  A mindful note for you
                </span>
                <h2 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-[#463226] sm:text-3xl">
                  Small steps count. Every day is a fresh start.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#6E5644] sm:text-base">
                  DayNest brings together your tasks, journal notes, calendar, learning roadmaps,
                  gentle daily habits, and supportive AI companions inside one soothing digital home
                  built around your privacy and personal pace.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start">
                  <Link
                    to="/signup"
                    className="inline-flex items-center gap-2 rounded-full bg-[#8564E0] px-6 py-3 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#7251CF]"
                  >
                    Create Your Free Space
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-full border border-[#DFCDBA] bg-white/90 px-6 py-3 text-sm font-bold text-[#5A4233] transition-colors hover:bg-[#FFF5EA]"
                  >
                    Welcome Back &rarr; Sign In
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 mt-10 border-t border-[#EFE3D4] bg-[#FFF9F2]/90">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 py-9 text-center sm:px-6 md:flex-row md:text-left lg:px-8">
          <div className="flex flex-col items-center gap-1.5 md:items-start">
            <DayNestLogo size="sm" showTagline={true} />
            <p className="mt-1 text-xs font-medium text-[#8C7362]">
              Made for your little everyday adventures.
            </p>
          </div>

          <nav className="flex flex-wrap items-center justify-center gap-5 text-xs font-semibold text-[#6E5644]" aria-label="Footer navigation">
            <a href="#top" className="hover:text-[#7251CF]">
              Home
            </a>
            <a href="#features" className="hover:text-[#7251CF]">
              Features
            </a>
            <a href="#about" className="hover:text-[#7251CF]">
              About
            </a>
            <Link to="/login" className="hover:text-[#7251CF]">
              Sign In
            </Link>
            <Link to="/signup" className="hover:text-[#7251CF]">
              Get Started
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
