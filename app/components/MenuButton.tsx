"use client";

import { AlignCenter, ChevronDown } from "@deemlol/next-icons";
import { setMenuVisibility, setOpenContact } from "../features/counterSlice";
import { useAppDispatch, useAppSelector } from "../hooks";
import clsx from "clsx";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { routing } from "../i18n/routing";
import LanguageSwitcher from "./LanguageSwitcher";
import { m, MotionValue } from "framer-motion";
import { useRef } from "react";
import SocialSwitcher from "./SocialSwitcher";
import Image from "next/image";
import { useLocale } from "next-intl";

interface Props {
  menuTheme?: MotionValue<number>;
  hiddenMenu?: MotionValue<number>
}

export default function MenuButton({ menuTheme, hiddenMenu }: Props) {
  const menuVisibility  = useAppSelector((state) => state.siteState.menuVisible);
  const pathname        = usePathname();
  const dispatch        = useAppDispatch();
  const menuVoices      = useTranslations("menu");
  const [hidden, setHidden] = useState(() => (hiddenMenu ? hiddenMenu.get() < 0.5 : false));
  const [isDark, setIsDark] = useState(() => (menuTheme ? menuTheme.get() < 0.5 : false));
  
  const items = ["homepage", "products", "motor" , "about", "contacts"];
  const l = useLocale();
  const links = [
    `/${l}`,
    `/${l}/apwec-energia-rinnovabile`,
    `/${l}/six-phase-motor`,
    `/${l}/about-us`,
    '',
  ];
  const menuRef = useRef<HTMLDivElement>(null);

  // La voce attiva dipende SOLO dalla pagina in cui ci si trova realmente
  // (pathname), non da uno stato salvato: così non resta mai evidenziata
  // una pagina diversa da quella corrente. -1 = nessuna voce (es. privacy,
  // cookie, 404). "Contatti" apre un drawer, non è una pagina: mai attiva.
  const activeIndex = useMemo(() => {
    const segments = (pathname ?? "").split("/").filter(Boolean);
    if (segments.length && (routing.locales as readonly string[]).includes(segments[0])) {
      segments.shift();
    }
    switch (segments[0]) {
      case undefined:
        return 0;
      case "apwec-energia-rinnovabile":
        return 1;
      case "six-phase-motor":
        return 2;
      case "about-us":
        return 3;
      default:
        return -1;
    }
  }, [pathname]);

  useEffect(() => {
    if (!menuTheme) return;
    // Subscribe to changes
    const unsubscribe = menuTheme.on("change", (v) => {
      setIsDark(v < 0.5);
    });
    return unsubscribe;
  }, [menuTheme]);

  useEffect(() => {
    if (!hiddenMenu) return;
    // Subscribe to changes
    const unsubscribe = hiddenMenu.on("change", (v) => {
      setHidden(v < 0.5);
    });
    return unsubscribe;
  }, [hiddenMenu]);
  
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!menuVisibility) return;
  
      const el = menuRef.current;
      if (!el) return;
  
      if (!el.contains(e.target as Node)) {
        dispatch(setMenuVisibility(false));
      }
    };
  
    document.addEventListener("pointerdown", handleClickOutside);
    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
    };
  }, [menuVisibility, dispatch]);

  return (
    !hidden && <div
      ref={menuRef}
      className={clsx(
        "fixed bottom-4 left-1/2 -translate-x-1/2 z-50 overflow-visible", // overflow-visible so dropdown isn't clipped
        "p-4 pt-8",
        "flex flex-col items-center justify-center",
        "bg-[#F4F7FA]/20 backdrop-blur-xl backdrop-saturate-150",
        "items-center",
        "transition-all duration-700 ease-[cubic-bezier(.22,1,.36,1)] ease-[cubic-bezier(.16,1,.3,1)]",
        "after:absolute after:inset-0",
        "after:rounded-3xl",
        "after:pointer-events-none",
        !menuVisibility &&
          "min-h-[70px] min-w-[70px] max-h-[70px] max-w-[70px] mb-6 rounded-[999px]",
        menuVisibility &&
          "max-h-[85dvh] overflow-y-auto md:min-w-[550px] min-w-[min(350px,calc(100vw-2rem))] mb-6 bg-[#1A2127]/20 rounded-[28px]"
      )}
      style={{
        background:           "rgba(255, 255, 255, 0.18)",
        backdropFilter:       "blur(32px) saturate(180%)",
        WebkitBackdropFilter: "blur(32px) saturate(180%)",
        border:               "1px solid rgba(255,255,255,0.22)",
        boxShadow:            "0 8px 40px rgba(12,24,70,0.35), inset 0 1px 0 rgba(255,255,255,0.18)",
      }}
      aria-label="Apri menu di navigazione" 
    >
      {/* ── Expanded content ──────────────────────────────────────────── */}
      <div
        className={clsx(
          "relative z-10 flex flex-col gap-4 mt-6 w-full items-center mb-20 text-sm/6",
          "transition-all duration-700 ease-[cubic-bezier(.22,1,.36,1)]",
          menuVisibility
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-6 pointer-events-none"
        )}
      >
        {/* Logo */}
        <div
          className={clsx(
            "flex flex-col items-center w-full",
            "transition-all duration-700 ease-[cubic-bezier(.22,1,.36,1)] mb-2",
            menuVisibility
              ? "opacity-100 translate-y-0 delay-[400ms]"
              : "opacity-0 translate-y-6"
          )}
        >
         {isDark && <Image
            src="/full-logo-sinersys.png"
            alt="Logo Sinersys Full"
            className="h-12 w-auto object-contain"
            width={240}
            height={48}
            priority
          />}
          {!isDark && <Image
            src="/full-logo-sinersys_blu.png"
            alt="Logo Sinersys Full"
            className="h-12 w-auto object-contain"
            width={240}
            height={48}
            priority
          />}
          <m.h4 className="text-xs tracking-widest" style={{color: isDark ? "#F4F7FA" : "#1c398e"}}>
            NEW ENERGY FRONTIERS
          </m.h4>
        </div>

        {/* Nav items */}
        <div className="flex flex-col items-center w-full gap-1">
          {items.map((item, index, array) => {
            const reverseIndex = array.length - 1 - index;
            return (
              <Link key={item} href={links[index]}>
                <m.span
                  className={clsx(
                    "text-lg cursor-pointer",
                    "transition-[opacity,transform] duration-700 ease-[cubic-bezier(.22,1,.36,1)]",
                    "transition-[font-weight] duration-200",
                    menuVisibility
                      ? "opacity-100 translate-y-0"
                      : "opacity-0 translate-y-6",
                    index === activeIndex ? "font-extrabold" : "font-light"
                  )}
                  aria-current={index === activeIndex ? "page" : undefined}
                  style={{
                    transitionDelay: menuVisibility
                      ? `${reverseIndex * 120}ms`
                      : "0ms",
                    color: isDark ? "#F4F7FA" : "#1c398e"
                  }}
                  onClick={() => {
                    dispatch(setMenuVisibility(!menuVisibility));
                    if (item === "contacts") dispatch(setOpenContact(true));
                  }}
                >
                  {menuVoices(item)}
                </m.span>
              </Link>
            );
          })}
        </div>

        {/* ── Language switcher ──────────────────────────────────────── */}
        {/*
          overflow-visible on the parent container is required so the dropdown
          (which opens upward) is not clipped by the menu card.
        */}
        <div className="flex mb-4">
          <div
            className={clsx(
              "transition-all duration-700 ease-[cubic-bezier(.22,1,.36,1)]",
              menuVisibility
                ? "opacity-100 translate-y-0 delay-[200ms]"
                : "opacity-0 translate-y-4"
            )}
            // Stop click from toggling the menu when interacting with the switcher
            onClick={(e) => e.stopPropagation()}
          >
            <LanguageSwitcher isDark={isDark} />
          </div>
          <div
            className={clsx(
              "transition-all duration-700 ease-[cubic-bezier(.22,1,.36,1)]",
              "ml-12",
              menuVisibility
                ? "opacity-100 translate-y-0 delay-[200ms]"
                : "opacity-0 translate-y-4"
            )}
            // Stop click from toggling the menu when interacting with the switcher
            onClick={(e) => e.stopPropagation()}
          >
            <SocialSwitcher isDark={isDark} />
          </div>
        </div>
      </div>

      {/* ── Toggle icon ───────────────────────────────────────────────── */}
      <div className={clsx("z-10", "absolute bottom-4 left-1/2 -translate-x-1/2")}>
        {!menuVisibility && (
          <AlignCenter
            size="40px"
            color={isDark ? "#F4F7FA" : "#1c398e"}
            className="cursor-pointer mt-1"
            onClick={() => dispatch(setMenuVisibility(!menuVisibility))}
          />
        )}
        {menuVisibility && (
          <ChevronDown
            size="40px"
            color={isDark ? "#F4F7FA" : "#1c398e"}
            className="cursor-pointer"
            onClick={() => dispatch(setMenuVisibility(!menuVisibility))}
          />
        )}
      </div>
    </div>
  );
}
