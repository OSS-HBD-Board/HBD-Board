"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Pencil } from "lucide-react";
import { fetchLetters } from "@/lib/letters";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Tags that may appear in a letter. Everything else is unwrapped or dropped.
const ALLOWED_TAGS = new Set([
  "P", "BR", "STRONG", "B", "EM", "I", "S",
  "H1", "H2", "H3", "UL", "OL", "LI", "BLOCKQUOTE",
]);
// Tags whose inner text must never be shown
const DROPPED_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);

// Letters are written by anyone and stored as HTML, so never render them as-is.
// This rebuilds the HTML from scratch: only allowed tag names, no attributes,
// and text nodes are re-created (so they get escaped). DOMParser builds an inert
// document, so scripts and onerror handlers never run while parsing.
function sanitizeLetterHtml(html) {
  if (!html) return "";
  const source = new DOMParser().parseFromString(html, "text/html").body;
  const output = document.createElement("div");

  const copy = (from, to) => {
    from.childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        to.appendChild(document.createTextNode(node.textContent));
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (ALLOWED_TAGS.has(node.tagName)) {
          const el = document.createElement(node.tagName.toLowerCase());
          copy(node, el);
          to.appendChild(el);
        } else if (!DROPPED_TAGS.has(node.tagName)) {
          copy(node, to); // unknown tag: drop the tag, keep its text
        }
      }
    });
  };

  copy(source, output);
  return output.innerHTML;
}

// Plain text of a letter, used for card previews and search
function toPlainText(html) {
  if (!html) return "";
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// Author avatar: a DiceBear character generated from the author's name.
// Same name => same seed => same character, and it uses the same style as the write page.
const AVATAR_COLORS = [
  "bg-peach-tint text-light-on-primary-container",
  "bg-butter-tint text-light-on-secondary-container",
  "bg-pastel-blue text-light-tertiary",
];

function AuthorAvatar({ name, index, className = "w-11 h-11" }) {
  // If the image fails to load (network error etc.), show the first letter instead
  const [failed, setFailed] = useState(false);

  return (
    <div
      aria-hidden="true"
      className={`${className} ${AVATAR_COLORS[index % AVATAR_COLORS.length]} shrink-0 rounded-full border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex items-center justify-center font-title text-title-md`}
    >
      {failed ? (
        (name || "?").trim().charAt(0)
      ) : (
        <img
          src={`https://api.dicebear.com/11.x/avataaars/svg?seed=${encodeURIComponent(name || "default")}`}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      )}
    </div>
  );
}

export default function LetterPage() {
  const router = useRouter();
  const [letters, setLetters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);

  // Load letters from Supabase once when the page opens
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await fetchLetters();
      if (cancelled) return;
      if (error) {
        console.error("Failed to load letters:", error.message);
        setErrorMsg("편지를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
      } else {
        setLetters(data ?? []);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Compute the plain text once per fetch so typing in the search box stays fast
  const items = useMemo(
    () => letters.map((l) => ({ ...l, plain: toPlainText(l.content) })),
    [letters]
  );

  // Search by title, author name or letter text
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((l) =>
      [l.title, l.author_name, l.plain].some((v) => (v || "").toLowerCase().includes(q))
    );
  }, [items, query]);

  const openLetter = (letter, index) => setSelected({ ...letter, index });
    return (
    <div className="min-h-screen w-full bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <div className="max-w-6xl mx-auto px-gutter-md pt-gutter-lg pb-24 md:px-page-margin md:py-section lg:pr-24">
        <main className="flex flex-col gap-gutter-lg md:gap-gutter-xl">
          {/* Header: title, count, search, write button */}
          <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md lg:gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg">
                  받은 생일 편지함
                </h1>
                <span className="font-label text-label-sm md:text-label-lg px-2.5 md:px-3 py-0.5 md:py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container tabular-nums">
                  총 {letters.length}통
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                친구들과 가족들이 보내온 소중한 생일 축하 편지를 한눈에 모아보세요.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-md">
              <label className="relative flex items-center w-full sm:w-64">
                <span className="sr-only">편지 검색</span>
                <Search
                  aria-hidden="true"
                  className="w-5 h-5 text-light-on-surface-variant absolute left-3.5 pointer-events-none"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="보낸 사람이나 내용 검색"
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-peach-tint focus:outline-none transition-colors"
                />
              </label>

              <button
                type="button"
                onClick={() => router.push("/write")}
                className="inline-flex items-center justify-center gap-gutter-sm px-6 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors"
              >
                <Pencil aria-hidden="true" className="w-5 h-5" />
                <span className="font-label text-label-lg">나도 편지 쓰기</span>
              </button>
            </div>
          </header>

          {/* Status messages */}
          {loading && (
            <p className="text-center py-section font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              편지를 불러오는 중이에요...
            </p>
          )}
          {!loading && errorMsg && (
            <p role="alert" className="text-center py-section font-body text-body-md text-light-error dark:text-dark-error">
              {errorMsg}
            </p>
          )}
          {!loading && !errorMsg && letters.length === 0 && (
            <div className="text-center py-section flex flex-col items-center gap-gutter-md">
              <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
                아직 도착한 편지가 없어요. 첫 번째 편지를 남겨 주세요!
              </p>
              <button
                type="button"
                onClick={() => router.push("/write")}
                className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors"
              >
                편지 쓰러 가기
              </button>
            </div>
          )}
          {!loading && !errorMsg && letters.length > 0 && filtered.length === 0 && (
            <p className="text-center py-section font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              검색 결과가 없어요.
            </p>
          )}

          {/* Letter cards */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md md:gap-gutter-lg items-stretch">
            {filtered.map((letter, i) => (
              <div
                key={letter.id}
                role="button"
                tabIndex={0}
                onClick={() => openLetter(letter, i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openLetter(letter, i);
                  }
                }}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-md md:p-gutter-lg shadow-sm hover:border-light-primary hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-transform cursor-pointer flex flex-col justify-between gap-gutter-md h-full"
              >
                <div className="flex flex-col gap-gutter-md">
                  <header className="flex items-center gap-gutter-sm">
                    <AuthorAvatar name={letter.author_name} index={i} />
                    <div className="min-w-0">
                      <h2 className="font-title text-title-md truncate">
                        {letter.title || "제목 없는 편지"}
                      </h2>
                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {letter.author_name} · {formatDate(letter.created_at)}
                      </p>
                    </div>
                  </header>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-3">
                    {letter.plain}
                  </p>
                </div>

                <footer className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                  {letter.weather_emoji ? (
                    <span className="font-label text-label-sm px-2.5 py-0.5 rounded-full bg-butter-tint text-light-on-secondary-container">
                      {letter.weather_emoji} 작성 당시 날씨
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="font-label text-label-sm text-light-on-primary-container dark:text-dark-primary">
                    자세히 읽기 →
                  </span>
                </footer>
              </div>
            ))}
          </section>
        </main>
      </div>

      {/* Letter detail popup */}
      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto rounded-xl p-gutter-lg md:p-gutter-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant">
          {selected && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-gutter-sm pr-8 text-left">
                  <AuthorAvatar name={selected.author_name} index={selected.index} className="w-12 h-12" />
                  <div className="min-w-0">
                    <DialogTitle className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                      {selected.title || "제목 없는 편지"}
                    </DialogTitle>
                    <DialogDescription className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {selected.author_name} · {formatDate(selected.created_at)}
                      {selected.weather_emoji ? ` · ${selected.weather_emoji}` : ""}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div
                className="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface leading-relaxed break-words
                  [&_p]:mb-3 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mb-3 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mb-2
                  [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3
                  [&_blockquote]:border-l-4 [&_blockquote]:border-light-primary [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:mb-3"
                dangerouslySetInnerHTML={{ __html: sanitizeLetterHtml(selected.content) }}
              />

              <div className="flex justify-end">
                <DialogClose asChild>
                  <button
                    type="button"
                    className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors"
                  >
                    닫기
                  </button>
                </DialogClose>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}