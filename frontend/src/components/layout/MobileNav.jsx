import { NavLink } from "react-router-dom";
import { navItems } from "./Sidebar";
import { cx } from "../../lib/format";

export function MobileNav() {
  return (
    <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-30 grid h-[var(--mobile-nav-height)] grid-cols-3 border-t border-line bg-bg/95 backdrop-blur md:hidden">
      {navItems.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => cx("flex flex-col items-center justify-center gap-1 text-caption font-semibold", isActive ? "text-fg" : "text-fg-3")}
        >
          {({ isActive }) => (
            <>
              <Icon className={cx("size-5", isActive && "text-brand")} />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
