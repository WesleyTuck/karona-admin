"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { clearToken, useAdminPermissions } from "@/lib/api";
import { Activity, Car, LayoutDashboard, LogOut, MapPin, Menu, ShieldCheck, Users, Settings, Wallet, X } from "lucide-react";

const NAV = [
  { href: "/dashboard", label: "Visão geral", icon: LayoutDashboard, permission: null },
  { href: "/verificacoes", label: "Verificações", icon: ShieldCheck, permission: "MANAGE_VERIFICATIONS" },
  { href: "/usuarios", label: "Administradores", icon: Users, permission: "MANAGE_USERS" },
  { href: "/sob-demanda", label: "Sob demanda", icon: Car, permission: "MANAGE_SETTINGS" },
  { href: "/recebedores", label: "Recebedores", icon: Wallet, permission: "MANAGE_SETTINGS" },
  { href: "/configuracoes", label: "Configurações", icon: Settings, permission: "MANAGE_SETTINGS" },
  { href: "/auditoria", label: "Auditoria", icon: Activity, permission: "MANAGE_SETTINGS" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const permissions = useAdminPermissions() ?? [];
  const [menuOpen, setMenuOpen] = useState(false);

  function logout() {
    clearToken();
    router.push("/login");
  }

  const visibleNav = NAV.filter(
    ({ permission }) => permission === null || permissions.includes(permission),
  );

  return (
    <aside className="admin-sidebar sticky top-0 z-20 flex flex-col border-b border-slate-200 lg:h-screen lg:w-60 lg:shrink-0 lg:border-r lg:border-b-0">
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="grid size-10 place-items-center rounded-xl bg-[#ff8848] text-[#25150d]">
          <MapPin size={20} />
        </div>
        <div>
          <div className="text-lg font-bold leading-none tracking-tight">Karona</div>
          <div className="mt-1 text-xs text-slate-400">Administração</div>
        </div>
      </div>

      {/* Nav */}
      <button
        type="button"
        aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
        aria-expanded={menuOpen}
        aria-controls="admin-main-nav"
        onClick={() => setMenuOpen(!menuOpen)}
        className="absolute top-5 right-16 grid size-10 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
      >
        {menuOpen ? <X size={20} /> : <Menu size={20} />}
      </button>
      <nav id="admin-main-nav" aria-label="Menu principal" className={`${menuOpen ? "flex" : "hidden"} max-h-[70vh] flex-1 flex-col gap-1 overflow-y-auto px-3 pb-3 lg:flex lg:max-h-none lg:pt-5`}>
        {visibleNav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              aria-current={active ? "page" : undefined}
              className={`flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-[#40291f] text-[#ffac7b]"
                  : "text-slate-500 hover:bg-slate-100 hover:text-white"
              }`}
            >
              <Icon size={16} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="absolute top-5 right-3 lg:static lg:border-t lg:border-slate-200 lg:px-3 lg:py-4">
        <button
          onClick={logout}
          className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-white"
        >
          <LogOut size={16} />
          <span className="sr-only lg:not-sr-only">Sair</span>
        </button>
      </div>
    </aside>
  );
}
