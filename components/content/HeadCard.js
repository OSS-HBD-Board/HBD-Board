"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import dc from "@/lib/DataConfig";
import { supabase } from "@/lib/supabase";
import { ExternalLink, Github, ImagePlus } from "lucide-react";

// Supabase 사진 저장소 설정
const bucket = supabase.storage.from("hbd-main-photo");
const fileName = "cover.jpg";
const photoUrl = bucket.getPublicUrl(fileName).data.publicUrl;


// 사진 크기 조절 및 압축
async function preparePhoto(file) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  ) {
    throw new Error("10MB 이하 JPG, PNG, WebP 사진을 선택해 주세요.");
  }

  const image = await createImageBitmap(file);

  try {
    const canvas = document.createElement("canvas");

    const scale = Math.min(
      1,
      960 / Math.max(image.width, image.height)
    );

    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.drawImage(
      image,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.88)
    );

    if (!blob || blob.size > 2097152) {
      throw new Error("사진 크기를 줄여 주세요.");
    }

    return blob;
  } finally {
    image.close();
  }
}


// 생일 사진 컴포넌트
function BirthdayPhoto() {
  const input = useRef(null);
  const busy = useRef(false);
  const version = useRef(0);

  const [src, setSrc] = useState("");
  const [ready, setReady] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");


  // 기존에 저장된 사진 불러오기
  useEffect(() => {
    let active = true;
    let reading = false;

    async function refreshPhoto() {
      if (busy.current || reading || document.hidden) {
        return;
      }

      reading = true;

      const request = version.current;

      try {
        const { data, error } = await bucket.list("", {
          search: fileName,
        });

        if (error) throw error;

        if (!active || request !== version.current) {
          return;
        }

        const photo = data.find(
          (item) => item.name === fileName
        );

        setSrc(
          photo
            ? photoUrl + "?v=" + encodeURIComponent(photo.updated_at)
            : ""
        );

        setReady(true);
      } catch {
        if (active && request === version.current) {
          setReady(false);
        }
      } finally {
        reading = false;
      }
    }

    void refreshPhoto();

    // 10초마다 새로운 사진 확인
    const id = setInterval(refreshPhoto, 10000);

    document.addEventListener(
      "visibilitychange",
      refreshPhoto
    );

    return () => {
      active = false;

      clearInterval(id);

      document.removeEventListener(
        "visibilitychange",
        refreshPhoto
      );
    };
  }, []);


  // 사진 업로드 및 기존 사진 교체
  async function upload(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || busy.current) return;

    busy.current = true;
    version.current++;

    setUploading(true);
    setError("");

    try {
      const blob = await preparePhoto(file);

      const { error } = await bucket.upload(
        fileName,
        blob,
        {
          upsert: true,
          contentType: "image/jpeg",
          cacheControl: "0",
        }
      );

      if (error) {
        throw new Error(
          "업로드 실패 · Storage 설정을 확인해 주세요."
        );
      }

      setSrc(photoUrl + "?v=" + Date.now());
      setReady(true);

    } catch (err) {
      setError(
        err instanceof TypeError ||
        err instanceof DOMException
          ? "사진을 읽지 못했어요. 다른 사진을 선택해 주세요."
          : err.message
      );
    } finally {
      busy.current = false;
      setUploading(false);
    }
  }


  return (
    <div className="w-36 shrink-0 self-center text-center">

      {/* 사진 파일 선택 */}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={upload}
      />

      {/* 사진 추가 버튼 */}
      <button
        type="button"
        disabled={uploading || !ready}
        aria-label={src ? "공개 사진 교체" : "공개 사진 추가"}
        onClick={() => input.current?.click()}
        className="group relative flex h-36 w-36 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-pink-300 bg-pink-50 text-pink-800 transition hover:bg-pink-100 focus-visible:ring-2 focus-visible:ring-pink-400"
      >

        {src ? (
          <>
            {/* 저장된 사진 표시 */}
            <img
              src={src}
              alt="생일 축하 사진"
              className="h-full w-full object-cover"
              onError={() =>
                setError("사진을 표시할 수 없어요.")
              }
              onLoad={() =>
                setError((old) =>
                  old === "사진을 표시할 수 없어요."
                    ? ""
                    : old
                )
              }
            />

            {/* 사진 교체 버튼 */}
            <span className="absolute bottom-0 inset-x-0 bg-black/50 py-1 text-xs text-white">
              {uploading ? "저장 중…" : "사진 교체"}
            </span>
          </>
        ) : (
          <>
            {/* 사진이 없을 때 */}
            <span className="flex flex-col items-center gap-2 text-sm font-medium">
              <ImagePlus size={26} aria-hidden="true" />

              {uploading
                ? "저장 중…"
                : ready
                ? "사진 추가"
                : "사진 확인 중…"}
            </span>
          </>
        )}

      </button>

      {/* 오류 메시지 */}
      {ready === false && (
        <p
          role="alert"
          className="mt-1 text-xs text-red-600"
        >
          사진 연결 실패 · 재시도 중
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-1 text-xs text-red-600"
        >
          {error}
        </p>
      )}

    </div>
  );
}


// 삼행시 입력창 설정
const rows = [
  ["line1", "첫 번째 줄", "bg-pink-100 text-pink-700"],
  ["line2", "두 번째 줄", "bg-blue-100 text-blue-700"],
  ["line3", "세 번째 줄", "bg-yellow-100 text-yellow-700"],
];


export default function HeadCard() {
  const router = useRouter();

  const [lines, setLines] = useState(null);
  const [status, setStatus] = useState("불러오는 중…");
  const [leaving, setLeaving] = useState(false);

  const pending = useRef({});
  const timer = useRef(null);
  const writing = useRef(null);
  const revision = useRef(0);
  const focused = useRef(null);
  const composing = useRef(false);


  // 삼행시 Supabase 저장
  function save() {
    clearTimeout(timer.current);

    if (writing.current) return writing.current;

    if (!Object.keys(pending.current).length) {
      return Promise.resolve(true);
    }

    writing.current = Promise.resolve().then(async () => {
      try {
        while (Object.keys(pending.current).length) {
          const patch = pending.current;

          pending.current = {};

          try {
            const { error } = await supabase
              .from("birthday_poem")
              .update(patch)
              .eq("id", 1)
              .select("id")
              .single();

            if (error) throw error;

          } catch {
            pending.current = {
              ...patch,
              ...pending.current,
            };

            setStatus("저장 실패 · 다시 시도해 주세요");

            return false;
          }
        }

        setStatus("저장됨");

        return true;

      } finally {
        writing.current = null;
      }
    });

    return writing.current;
  }


  // 기존에 저장된 삼행시 불러오기
  useEffect(() => {
    let active = true;
    let reading = false;

    async function refresh() {
      if (
        reading ||
        writing.current ||
        Object.keys(pending.current).length ||
        document.hidden ||
        focused.current
      ) {
        return;
      }

      reading = true;

      const version = revision.current;

      try {
        const { data, error } = await supabase
          .from("birthday_poem")
          .select("line1,line2,line3")
          .eq("id", 1)
          .single();

        if (error) throw error;

        if (
          active &&
          version === revision.current &&
          !focused.current
        ) {
          setLines(data);

          setStatus((old) =>
            old === "저장됨" ? old : ""
          );
        }

      } catch {
        if (active && version === revision.current) {
          setStatus("불러오기 실패 · 자동 재시도 중");
        }
      } finally {
        reading = false;
      }
    }


    function visibility() {
      if (document.hidden) {
        void save();
      } else {
        void refresh();
      }
    }


    function warn(event) {
      if (
        writing.current ||
        Object.keys(pending.current).length
      ) {
        event.preventDefault();
        event.returnValue = "";
      }
    }


    void refresh();

    const interval = setInterval(refresh, 5000);

    document.addEventListener(
      "visibilitychange",
      visibility
    );

    window.addEventListener("beforeunload", warn);

    return () => {
      active = false;

      clearInterval(interval);

      document.removeEventListener(
        "visibilitychange",
        visibility
      );

      window.removeEventListener("beforeunload", warn);

      void save();
    };
  }, []);


  // 삼행시 입력 후 자동 저장
  function change(key, value) {
    revision.current++;

    setLines((old) => ({
      ...old,
      [key]: value,
    }));

    pending.current[key] = value;

    setStatus("저장 중…");

    clearTimeout(timer.current);

    if (!composing.current) {
      timer.current = setTimeout(save, 500);
    }
  }


  // 페이지 이동 전 저장
  async function navigate(path) {
    setLeaving(true);

    if (await save()) {
      router.push(path);
    } else {
      setLeaving(false);
    }
  }


  return (
    <div className="headCard-container w-full mb-12 animate-in fade-in slide-in-from-bottom-4 duration-1000">

      {/* 생일 배지 */}
      <div className="inline-block bg-yellow-100 text-yellow-800 rounded-full px-4 py-1 text-sm mb-8">
        🎂 HAPPY BIRTHDAY
      </div>


      {/* 제목 및 소개 */}
      <div className="mb-6">
        <h1 className="text-3xl md:text-4xl font-bold leading-tight">
          오늘의 주인공을 위한
          <br />
          세 줄의 생일 삼행시
        </h1>

        <p className="text-sm text-muted-foreground mt-4">
          {dc.headCard.content}
        </p>
      </div>


      {/* 삼행시 + 사진 전체 영역 */}
      <div className="flex flex-col sm:flex-row gap-6 p-6 bg-white dark:bg-card rounded-2xl border border-border shadow-sm">

        {/* 왼쪽 삼행시 입력 영역 */}
        <div className="flex min-w-0 flex-1 flex-col gap-5">

          {rows.map(([key, label, color], i) => (
            <label
              key={key}
              className="flex items-center gap-4"
            >

              <span
                className={
                  "w-9 h-9 shrink-0 rounded-full flex items-center justify-center font-bold " +
                  color
                }
              >
                {i + 1}
              </span>

              <input
                className="text-lg w-full min-w-0 bg-transparent outline-none"
                type="text"
                aria-label={label}
                placeholder={label}
                maxLength={200}
                disabled={!lines || leaving}
                value={lines?.[key] ?? ""}

                onFocus={() => {
                  focused.current = key;
                }}

                onCompositionStart={() => {
                  composing.current = true;
                  clearTimeout(timer.current);
                }}

                onCompositionEnd={(e) => {
                  composing.current = false;
                  change(key, e.currentTarget.value);
                }}

                onChange={(e) => {
                  change(key, e.target.value);
                }}

                onBlur={() => {
                  focused.current = null;
                  composing.current = false;
                  void save();
                }}
              />

            </label>
          ))}

        </div>


        {/* 오른쪽 사진 추가 영역 */}
        <BirthdayPhoto />

      </div>


      {/* 저장 상태 표시 */}
      <div className="mt-2 text-xs text-muted-foreground">
        삼행시와 사진은 누구나 볼 수 있고 바꿀 수 있어요.
        수정하면 자동 저장돼요.{" "}

        <span role="status">{status}</span>{" "}

        {status.startsWith("저장 실패") && (
          <button
            type="button"
            className="underline"
            onClick={() => void save()}
          >
            다시 저장
          </button>
        )}
      </div>


      {/* 편지 작성 및 보기 버튼 */}
      <div className="flex flex-wrap gap-3 pt-6">

        <Button
          disabled={leaving}
          onClick={() => navigate("/write")}
          className="rounded-full px-6 py-5 bg-pink-300 text-pink-950 hover:bg-pink-400 transition-all duration-500 hover:scale-105"
        >
          {dc.headCard.button1}
        </Button>

        <Button
          disabled={leaving}
          variant="outline"
          onClick={() => navigate("/letter")}
          className="rounded-full px-6 py-5"
        >
          {dc.headCard.button2}
        </Button>

      </div>


      {/* 기존 제작자 및 오픈소스 링크 */}
      <div className="flex flex-wrap items-center gap-6 mt-16 pt-6 border-t border-border">

        <a
          href="https://www.facebook.com/yun.khngn/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />

          <span className="text-sm tracking-wide">
            Created by @yun.khngn
          </span>
        </a>

        <a
          href="https://github.com/yunkhngn/online-guestbook"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <Github className="w-3.5 h-3.5" />

          <span className="text-sm tracking-wide">
            Open Source
          </span>
        </a>

      </div>
    </div>
  );
}
