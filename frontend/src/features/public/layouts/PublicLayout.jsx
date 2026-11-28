import { useState, useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

import { GraduationCap, Menu, X, ArrowUpRight } from "lucide-react";

import MainFooter from "../components/MainFooter";
import { useScrollNavbar } from "../hooks/useScrollNavbar";
import "../styles/public-release.css";

export function PublicLayout() {
  const { pathname } = useLocation();

  const home = pathname === "/";

  const [open, setOpen] = useState(false);
  const { hidden, atTop } = useScrollNavbar(pathname, open);
  useEffect(()=>setOpen(false),[pathname]);
  useEffect(()=>{if(!open)return;const close=e=>{if(e.key==='Escape')setOpen(false)};document.addEventListener('keydown',close);return()=>document.removeEventListener('keydown',close)},[open]);

  const links = [
    ["Home", "/"],
    ["Explore Institutes", "/explore"],
    ["About Us", "/about"],
    ["Contact Us", "/contact"],
    ["Login", "/login"],
  ];

  return (
    <div className={`release-public min-h-screen bg-slate-50 ${home ? "release-public-home" : "release-public-inner"}`}>
      <a href="#main" className="release-skip">Skip to content</a>
      {/* Header */}
      <header
        className={`release-public-navbar ${home && atTop ? "is-transparent text-white" : "is-solid text-slate-900"}`}
        data-hidden={hidden}
        data-menu-open={open}
      >
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-5 lg:px-12">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-3 text-inherit no-underline"
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600 text-white">
              <GraduationCap size={25} />
            </span>

            <span className="text-xl font-bold">
              Edu<span className={home && atTop ? "text-teal-300" : "text-teal-700"}>Manage</span>
              <small className="block text-[9px] uppercase tracking-[.2em]">
                Building futures
              </small>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            className="hidden items-center gap-4 lg:flex xl:gap-6"
            aria-label="Main navigation"
          >
            {links.map(([label, to]) => (
              <NavLink
                end={to === "/"}
                key={to}
                to={to}
                className={({ isActive }) =>
                  `text-sm font-semibold no-underline transition-colors ${
                    isActive
                      ? home && atTop ? "text-teal-300" : "text-blue-700"
                      : home && atTop ? "text-inherit hover:text-teal-300" : "text-inherit hover:text-blue-700"
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Explore Button */}
          <Link
            to="/explore"
            className="hidden items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white no-underline transition hover:bg-blue-500 xl:flex"
          >
            Explore Now
            <ArrowUpRight size={16} />
          </Link>

          {/* Mobile Menu Button */}
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="public-mobile-navigation"
            onClick={() => setOpen(!open)}
            className="rounded-lg p-2 transition hover:bg-slate-100/10 lg:hidden"
          >
            {open ? <X size={25} /> : <Menu size={25} />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {open && (
          <nav id="public-mobile-navigation"
            className="mx-4 rounded-xl bg-slate-950 p-5 text-white shadow-xl lg:hidden"
            aria-label="Mobile navigation"
          >
            {links.map(([label, to]) => (
              <NavLink
                end={to === "/"}
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `block py-3 text-sm font-medium no-underline transition-colors ${
                    isActive
                      ? "text-blue-400"
                      : "text-white hover:text-blue-400"
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main
        id="main" tabIndex={-1}
        className={home ? "" : "mx-auto max-w-7xl px-5 py-10 lg:px-8"}
      >
        <Outlet />
      </main>

      {/* Footer */}
      <MainFooter />
    </div>
  );
}

export default PublicLayout;
