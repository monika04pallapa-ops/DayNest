import VisualEffects from "./VisualEffects";
import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  CheckSquare,
  FileText,
  Calendar as CalendarIcon,
  Map as MapIcon,
  Bell,
  Repeat,
  Bot,
  Sparkles,
  Gift,
  Settings,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
} from "lucide-react";
import { DayNestLogo } from "./Logo";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/todos", label: "To-Do List", icon: CheckSquare },
  { to: "/notes", label: "Notes", icon: FileText },
  { to: "/calendar", label: "Calendar", icon: CalendarIcon },
  { to: "/roadmaps", label: "Learning Roadmap", icon: MapIcon },
  { to: "/reminders", label: "Reminders", icon: Bell },
  { to: "/habits", label: "Daily Habits", icon: Repeat },
  { to: "/assistant", label: "AI Assistant", icon: Bot },
  { to: "/motivation", label: "Motivation Corner", icon: Sparkles },
  { to: "/stickerverse", label: "Stickerverse", icon: Gift },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function Layout() {
  const { user, logout } = useAuth();
  const { theme, colorMode, applyTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = (user?.full_name || "D")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    showToast("Signed out of DayNest. See you soon!", "info");
    navigate("/login");
  };

  const toggleMode = () => {
    applyTheme(theme, colorMode === "light" ? "dark" : "light");
  };

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 pt-6 pb-4 flex items-center justify-between">
        <div className="dn-sidebar-brand">
          <DayNestLogo size="md" showTagline />

          <span className="dn-brand-paw" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="currentColor">
              <ellipse cx="7" cy="12" rx="3" ry="4" />
              <ellipse cx="13" cy="6" rx="3" ry="4" />
              <ellipse cx="21" cy="6" rx="3" ry="4" />
              <ellipse cx="27" cy="12" rx="3" ry="4" />
              <path d="M16 13C10 13 5 21 8 25C11 29 14 25 16 25C19 25 22 29 25 25C28 21 22 13 16 13Z" />
            </svg>
          </span>
        </div>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg opacity-70 hover:opacity-100"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `dn-nav-link flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive ? "font-semibold shadow-xs" : "hover:opacity-90"
                }`
              }
              style={({ isActive }) =>
                isActive
                  ? {
                      backgroundColor: "var(--accent-soft)",
                      color: "var(--accent)",
                    }
                  : {
                      color: "var(--text-secondary)",
                    }
              }
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div
        className="p-3 m-3 rounded-2xl border"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0"
            style={{
              backgroundColor: "var(--accent)",
              color: "var(--accent-fg)",
            }}
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold truncate">
              {user?.full_name}
            </div>
            <div
              className="text-[11px] truncate"
              style={{ color: "var(--text-muted)" }}
            >
              {user?.email}
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-1.5">
          <button
            onClick={toggleMode}
            className="dn-btn-secondary flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs"
            title="Switch Light / Dark variation"
          >
            {colorMode === "light" ? (
              <Moon className="w-3.5 h-3.5" />
            ) : (
              <Sun className="w-3.5 h-3.5" />
            )}
            <span>{colorMode === "light" ? "Dark" : "Light"}</span>
          </button>
          <button
            onClick={handleLogout}
            className="dn-btn-secondary flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs text-rose-500"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen flex"
      style={{ backgroundColor: "var(--bg-app)" }}
    >
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 border-r z-30"
        style={{
          backgroundColor: "var(--bg-sidebar)",
          borderColor: "var(--border-subtle)",
        }}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className="relative w-72 max-w-[85vw] h-full border-r z-10"
            style={{
              backgroundColor: "var(--bg-sidebar)",
              borderColor: "var(--border-subtle)",
            }}
          >
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-68 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header
          className="lg:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-3 border-b backdrop-blur-md"
          style={{
            backgroundColor: "var(--bg-sidebar)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-xl border"
            style={{ borderColor: "var(--border-subtle)" }}
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <DayNestLogo size="sm" />
          <button
            onClick={toggleMode}
            className="p-2 rounded-xl border"
            style={{ borderColor: "var(--border-subtle)" }}
            aria-label="Toggle light/dark mode"
          >
            {colorMode === "light" ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4" />
            )}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-20 lg:pb-8">
          <div className="dn-effects-row"><VisualEffects /></div>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
