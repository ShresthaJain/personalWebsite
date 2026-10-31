"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { body, display } from "@/lib/fonts";
import { spreads } from "./spreads";

const chapters = [
  ["Cover", "/"],
  ["About", "/about"],
  ["Experience", "/experience"],
  ["Projects", "/projects"],
  ["Interests", "/interests"],
  ["Resume", "/resume"],
  ["Contact", "/contact"],
] as const;

const S = spreads.length;

const indexFor = (path: string) =>
  Math.max(
    0,
    spreads.findIndex((spread) => spread.path === path),
  );

const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3D8B]";

const ease = "900ms cubic-bezier(0.6, 0.05, 0.25, 1)";

function Page({
  side,
  n,
  children,
}: {
  side: "l" | "r";
  n: number;
  children: ReactNode;
}) {
  const shade =
    side === "r"
      ? "bg-[linear-gradient(to_right,rgba(15,74,51,0.22),transparent_10%)]"
      : "bg-[linear-gradient(to_left,rgba(15,74,51,0.22),transparent_10%)]";

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#F4FBF7] p-[8%] pb-[12%] ${shade}`}
    >
      {side === "l" && (
        <span
          className="absolute -bottom-[16%] -left-[14%] aspect-square w-[52%] rounded-full bg-[#DDF1E5]"
          aria-hidden
        />
      )}

      <div className="relative h-full">{children}</div>

      <span
        className={`${display.className} absolute bottom-[4.5%] ${
          side === "l" ? "left-[8%]" : "right-[8%]"
        } italic opacity-60`}
      >
        {n}
      </span>
    </div>
  );
}

export default function Book() {
  const pathname = usePathname();
  const router = useRouter();
  const navRef = useRef<HTMLElement>(null);

  const [{ idx, prev }, setPos] = useState(() => {
    const initialIndex = indexFor(pathname);
    return { idx: initialIndex, prev: initialIndex };
  });

  const [reduce, setReduce] = useState(false);
  const [openChapter, setOpenChapter] = useState<string | null>(null);

  // Keep the book in sync with route changes.
  useEffect(() => {
    setOpenChapter(null);

    setPos((current) =>
      spreads[current.idx].path === pathname
        ? current
        : {
            idx: indexFor(pathname),
            prev: current.idx,
          },
    );
  }, [pathname]);

  const jumpToSpread = useCallback(
    (to: number) => {
      const nextIndex = Math.min(S - 1, Math.max(0, to));

      setOpenChapter(null);
      setPos((current) =>
        current.idx === nextIndex
          ? current
          : {
              idx: nextIndex,
              prev: current.idx,
            },
      );

      const nextPath = spreads[nextIndex].path;

      if (pathname !== nextPath) {
        router.push(nextPath, { scroll: false });
      }
    },
    [pathname, router],
  );

  const step = useCallback(
    (direction: number) => {
      jumpToSpread(idx + direction);
    },
    [idx, jumpToSpread],
  );

  // Respect the visitor's motion preference.
  useEffect(() => {
    const query = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    const update = () => setReduce(query.matches);

    update();
    query.addEventListener("change", update);

    return () => query.removeEventListener("change", update);
  }, []);

  // Close dropdowns when clicking outside the navigation.
  useEffect(() => {
    if (!openChapter) return;

    const onPointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !navRef.current?.contains(event.target)
      ) {
        setOpenChapter(null);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);

    return () =>
      document.removeEventListener("pointerdown", onPointerDown);
  }, [openChapter]);

  // Arrow keys turn pages, except while using navigation or inputs.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      ) {
        return;
      }

      const target = event.target;

      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest("input, textarea, select") ||
          navRef.current?.contains(target))
      ) {
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        step(1);
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        step(-1);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  // Mobile displays the spreads as stacked pages.
  useEffect(() => {
    if (window.innerWidth < 768) {
      document.getElementById(`s${idx}`)?.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
      });
    }
  }, [idx, reduce]);

  const leaves = spreads.map((spread, i) => ({
    front:
      i === 0 ? (
        spread.right
      ) : (
        <Page side="r" n={2 * i + 1}>
          {spread.right}
        </Page>
      ),
    back: spreads[i + 1] ? (
      <Page side="l" n={2 * i + 2}>
        {spreads[i + 1].left}
      </Page>
    ) : null,
  }));

  const activePath = spreads[idx].path;

  return (
    <div
      className={`${body.className} min-h-screen px-4 py-6 md:py-8`}
    >
      <header className="relative z-50 mx-auto flex max-w-[1040px] flex-wrap items-center justify-between gap-4">
        <Link
          href="/"
          onClick={(event) => {
            if (
              event.button === 0 &&
              !event.metaKey &&
              !event.ctrlKey &&
              !event.shiftKey &&
              !event.altKey
            ) {
              event.preventDefault();
              jumpToSpread(0);
            }
          }}
          className={`${display.className} text-xl font-bold italic ${focus}`}
        >
          Shrestha Jain
        </Link>

        <nav
          ref={navRef}
          aria-label="Chapters"
          className="flex flex-wrap gap-1"
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;

            setOpenChapter(null);

            const group = (
              event.target as HTMLElement
            ).closest("[data-chapter]");

            group
              ?.querySelector<HTMLButtonElement>("[data-toggle]")
              ?.focus();
          }}
        >
          {chapters.map(([label, href]) => {
            const entries = spreads
              .map((spread, index) => ({ ...spread, index }))
              .filter((spread) => spread.path === href);

            const hasDropdown =
              entries.length > 1 &&
              (href === "/experience" || href === "/projects");

            const isOpen = openChapter === href;
            const menuId = `chapter-${label.toLowerCase()}`;

            return (
              <div key={href} data-chapter className="relative">
                <div
                  className={`flex items-center rounded-full ${
                    activePath === href ? "bg-[#FFC2DC]" : ""
                  }`}
                >
                  <Link
                    href={href}
                    aria-current={
                      activePath === href ? "page" : undefined
                    }
                    onClick={(event) => {
                      // Preserve open-in-new-tab behavior.
                      if (
                        event.button !== 0 ||
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.altKey
                      ) {
                        return;
                      }

                      const first = entries[0];
                      if (!first) return;

                      event.preventDefault();
                      jumpToSpread(first.index);
                    }}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition-colors hover:bg-[#F4FBF7] ${focus}`}
                  >
                    {label}
                  </Link>

                  {hasDropdown && (
                    <button
                      type="button"
                      data-toggle
                      aria-label={`${label} pages`}
                      aria-expanded={isOpen}
                      aria-controls={menuId}
                      onClick={() =>
                        setOpenChapter(
                          isOpen ? null : href,
                        )
                      }
                      className={`rounded-full px-2 py-2 text-sm hover:bg-[#F4FBF7] ${focus}`}
                    >
                      <span aria-hidden>
                        {isOpen ? "▴" : "▾"}
                      </span>
                    </button>
                  )}
                </div>

                {hasDropdown && (
                  <ul
                    id={menuId}
                    hidden={!isOpen}
                    className="absolute left-0 top-full z-50 mt-2 max-h-[60vh] w-[min(18rem,85vw)] space-y-1 overflow-y-auto rounded-2xl border border-[#DDF1E5] bg-[#F4FBF7] p-2 text-[#0F4A33] shadow-xl md:left-auto md:right-0"
                  >
                    {entries.map((entry, position) => (
                      <li key={entry.index}>
                        <button
                          type="button"
                          onClick={() =>
                            jumpToSpread(entry.index)
                          }
                          aria-current={
                            idx === entry.index
                              ? "page"
                              : undefined
                          }
                          className={`w-full rounded-xl px-4 py-3 text-left text-sm transition-colors ${focus} ${
                            idx === entry.index
                              ? "bg-[#FFC2DC]"
                              : "hover:bg-[#DDF1E5]"
                          }`}
                        >
                          {entry.title ??
                            `${label} ${position + 1}`}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>
      </header>

      <h1 className="sr-only">Shrestha Jain</h1>

      {/* Desktop: animated book */}
      <div className="hidden md:block">
        <div className="mx-auto mt-8 w-[min(92vw,1040px,calc((100vh_-_13rem)*1.538))] [container-type:inline-size]">
          <div
            className="text-[clamp(11px,1.5cqw,16px)] drop-shadow-[0_30px_30px_rgba(15,74,51,0.28)]"
            style={{
              transform: `translateX(${
                idx === 0 ? "-25%" : "0%"
              })`,
              transition: reduce
                ? "none"
                : `transform ${ease}`,
            }}
          >
            <div
              className="relative aspect-[2/1.3] w-full"
              style={{ perspective: "2400px" }}
            >
              <div
                className="absolute right-0 top-0 h-full w-1/2 rounded-r-2xl bg-[#0F4A33]"
                aria-hidden
              />

              {leaves.map((leaf, i) => {
                const isFlipped = i < idx;
                const k =
                  idx > prev ? i - prev : prev - 1 - i;

                const delay = reduce
                  ? 0
                  : Math.max(0, Math.min(k, 12)) * 70;

                return (
                  <div
                    key={i}
                    onClick={(event) => {
                      const target = event.target;

                      if (
                        target instanceof Element &&
                        target.closest(
                          "a, button, input, textarea, select",
                        )
                      ) {
                        return;
                      }

                      if (i === idx) step(1);
                      else if (i === idx - 1) step(-1);
                    }}
                    className="absolute right-0 top-0 h-full w-1/2 cursor-pointer"
                    style={{
                      transformOrigin: "left center",
                      transformStyle: "preserve-3d",
                      transform: isFlipped
                        ? "rotateY(-180deg)"
                        : "rotateY(0deg)",
                      zIndex: isFlipped ? i + 1 : S - i,
                      transition: reduce
                        ? "none"
                        : `transform ${ease} ${delay}ms, z-index 0s linear ${
                            delay + 450
                          }ms`,
                    }}
                  >
                    <div className="absolute inset-0 overflow-hidden rounded-r-2xl [backface-visibility:hidden]">
                      {leaf.front}
                    </div>

                    <div className="absolute inset-0 overflow-hidden rounded-l-2xl [backface-visibility:hidden] [transform:rotateY(180deg)]">
                      {leaf.back}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-10 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => step(-1)}
            disabled={idx === 0}
            className={`rounded-full bg-[#0F4A33] px-6 py-3 font-medium text-[#FFC2DC] disabled:opacity-30 ${focus}`}
          >
            Previous page
          </button>

          <button
            type="button"
            onClick={() => step(1)}
            disabled={idx === S - 1}
            className={`rounded-full bg-[#0F4A33] px-6 py-3 font-medium text-[#FFC2DC] disabled:opacity-30 ${focus}`}
          >
            Next page
          </button>
        </div>

        <p className="mt-4 text-center text-sm opacity-70">
          Click a page, use the arrow keys, or pick a chapter
          above.
        </p>
      </div>

      {/* Mobile: stacked pages */}
      <div className="mx-auto mt-8 max-w-xl space-y-12 text-[15px] md:hidden">
        {spreads.map((spread, i) => (
          <section
            key={i}
            id={`s${i}`}
            className="scroll-mt-4 space-y-3"
          >
            {i === 0 ? (
              <div className="h-[70vh] overflow-hidden rounded-3xl">
                {spread.right}
              </div>
            ) : (
              <>
                <div className="overflow-hidden rounded-3xl">
                  <Page side="l" n={2 * i}>
                    {spread.left}
                  </Page>
                </div>

                <div className="overflow-hidden rounded-3xl">
                  <Page side="r" n={2 * i + 1}>
                    {spread.right}
                  </Page>
                </div>
              </>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}