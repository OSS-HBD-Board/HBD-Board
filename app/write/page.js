"use client";

import React, { useEffect } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useGuestbook } from "@/components/context/GuestbookContext";
import RichEditor from "@/components/ui/RichEditor";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"; // Need to make sure I have Avatar component. If not, I'll use a simple div.
import { Button } from "@/components/ui/button";
import { Send, RefreshCcw } from "lucide-react";
import Submit from "@/components/content/Submit";
import useWeather from "@/hooks/useWeather";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function WritePage() {
  const router = useRouter();
  const { data, setData, available, setAvailable } = useGuestbook();
  const { weather } = useWeather();

  // If already submitted (available == false), redirect to letter
  useEffect(() => {
    if (!available) {
      router.push("/letter");
    }
  }, [available, router]);

  if (!available) return null;

  const handleContentChange = (html) => {
    setData({ ...data, message: html });
  };

  const handleResetData = () => {
    const initialData = {
      title: "",
      name: "",
      role: "",
      message: "",
    };
    setData(initialData);
    localStorage.removeItem("data");
    toast.success("Đã xóa dữ liệu tạm! 🗑️");
  };

  // Get current date formatted
  const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="min-h-screen w-full bg-[#F5F1FC] dark:bg-background text-foreground transition-colors duration-500 pb-20">
      <div className="mx-auto max-w-4xl px-4 py-10">

        {/* Date Header */}
        <div className="flex justify-between items-center mb-5">

          <button
            onClick={() => router.push("/")}
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            ← 홈으로
          </button>

          <div className="flex items-center gap-2">
            {weather && (
              <p
                className="rounded-full bg-[#DDEFFF] px-4 py-2 text-xs font-medium text-[#2F5878]"
                title="편지에 함께 저장되는 현재 날씨"
              >
                {weather.emoji} {weather.label}
                {weather.temp !== null ? ` ${weather.temp}°` : ""}
              </p>
            )}
            <p className="rounded-full bg-[#FFF0B8] px-4 py-2 text-xs font-medium text-[#806524]">
              작성일 : {today}
            </p>
          </div>

        </div>
        <div className="bg-white dark:bg-card border border-[#E2D8EF] dark:border-border rounded-3xl shadow-sm p-5 md:p-8 space-y-6">

          {/* Title Input */}
          <div className="border-b border-[#E2D8EF] dark:border-border pb-5">
            <input
              type="text"
              placeholder="따뜻한 편지 제목을 적어주세요"
              className="w-full bg-transparent text-xl md:text-3xl font-serif font-bold text-left text-[#514343] dark:text-foreground placeholder:text-[#8B8080] focus:outline-none"
              value={data.title}
              onChange={(e) => setData({ ...data, title: e.target.value })}
            />
          </div>

          {/* Author Section */}
          <div className="flex items-center gap-5 bg-[#F1ECF8] dark:bg-muted rounded-2xl p-5">

            <div className="w-16 h-16 shrink-0 rounded-full bg-muted overflow-hidden ring-2 ring-border relative group">

              {/* Placeholder Avatar */}
              <img
                src={`https://api.dicebear.com/11.x/avataaars/svg?seed=${encodeURIComponent(data.name || "default")}`}
                alt="Avatar"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex-1 min-w-0 space-y-2">

              <label htmlFor="sender-name" className="text-sm font-semibold">
                보내는 사람
              </label>

              <input
                id="sender-name"
                type="text"
                placeholder="이름 또는 별명"
                className="block w-full bg-white dark:bg-background border border-[#DCD0EC] dark:border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-purple-200"
                value={data.name}
                onChange={(e) => setData({ ...data, name: e.target.value })}
              />

            </div>
          </div>

          {/* Main Content Editor */}
          <div className="
    pt-1
    [&>div]:border-0
    [&>div]:bg-transparent
    [&>div]:rounded-none
    [&>div]:focus-within:ring-0

    [&>div>div:first-child]:bg-[#F1ECF8]
    [&>div>div:first-child]:rounded-xl
    [&>div>div:first-child]:border
    [&>div>div:first-child]:border-[#E2D8EF]
    [&>div>div:first-child]:mb-4

    [&>div>div:last-child]:border
    [&>div>div:last-child]:border-[#E2D8EF]
    [&>div>div:last-child]:rounded-xl
    [&>div>div:last-child]:p-4

    [&_.ProseMirror]:min-h-[220px]

    dark:[&>div>div:first-child]:bg-muted
    dark:[&>div>div:first-child]:border-border
    dark:[&>div>div:last-child]:border-border
">
            <RichEditor
              content={data.message}
              onChange={handleContentChange}
              placeholder="생일을 축하하는 따뜻한 마음을 전해보세요."
            />
          </div>


          {/* Custom Submit Area */}
          <div className="flex justify-end border-t border-[#E2D8EF] dark:border-border pt-5">
            <SubmitWrapper
              data={data}
              setData={setData}
              setAvailable={setAvailable}
              available={available}
              customRender={({ handleSubmit, isSubmitting }) => (
                <div className="flex w-full flex-col items-end gap-4">
                  {process.env.NODE_ENV === "development" && (
                    <div className="flex flex-col items-center gap-3 p-4 border border-dashed border-yellow-500/50 rounded-lg bg-yellow-500/5 w-full max-w-xs">
                      <span className="text-xs font-bold text-yellow-600 uppercase tracking-widest">Dev Tools</span>

                      <AlertDialog>
                        <AlertDialogTrigger asChild>

                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full text-red-500 hover:text-red-600 hover:bg-red-50"
                          >
                            <RefreshCcw className="w-3 h-3 mr-2" />
                            Reset Local Data
                          </Button>

                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Xóa dữ liệu?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Hành động này sẽ xóa toàn bộ nội dung cậu đang viết. Không thể hoàn tác được đâu nha.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Hủy</AlertDialogCancel>
                            <AlertDialogAction onClick={handleResetData} className="bg-red-500 text-white hover:bg-red-600">
                              Xóa luôn
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  )}

                  <Button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    size="lg"
                    className="rounded-xl px-8 py-6 text-base font-semibold bg-[#F8A9CE] text-[#71334E] hover:bg-[#F393C0] shadow-sm transition-all active:scale-95"
                  >
                    <Send className="mr-2 w-5 h-5" />
                    {isSubmitting ? "보내는 중..." : "편지 보내기"}
                  </Button>
                </div>
              )}
            />
          </div>

        </div>
      </div>
    </div>
  );
}

import SubmitWrapper from "@/components/content/Submit";