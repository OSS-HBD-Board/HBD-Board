import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import dc from "@/lib/DataConfig";
import { ExternalLink, BookOpen, Github } from "lucide-react";
import React, { useState } from "react";

const HeadCard = () => {
  const router = useRouter();

  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [line3, setLine3] = useState("");

  return (
    <div className="headCard-container w-full mb-12 animate-in fade-in slide-in-from-bottom-4 duration-1000">
      <div className="flex flex-col items-center gap-6 py-12">
          <input className="text-3xl text-center w-full"
            type="text"
            placeholder="첫 번째 줄"
            value={line1}
            onChange={(e) => setLine1(e.target.value)}
          />
          <input className="text-3xl text-center w-full"
            type="text"
            placeholder="두 번째 줄"
            value={line2}
            onChange={(e) => setLine2(e.target.value)}
          />
          <input className="text-3xl text-center w-full"
            type="text"
            placeholder="세 번째 줄"
            value={line3}
            onChange={(e) => setLine3(e.target.value)}
          />
      </div>

      <div className="max-w-xl mx-auto space-y-8 px-4 text-center">
        <div className="flex items-center justify-center gap-6">
          <div
            onClick={() => window.open("https://www.facebook.com/yun.khngn/", "_blank")}
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer border-b border-border pb-1"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="text-sm tracking-wide">Created by @yun.khngn</span>
          </div>

          <div
            onClick={() => window.open("https://github.com/yunkhngn/online-guestbook", "_blank")}
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer border-b border-border pb-1"
          >
            <Github className="w-3.5 h-3.5" />
            <span className="text-sm tracking-wide">Open Source</span>
          </div>
        </div>

        <div className="space-y-6 text-lg text-muted-foreground leading-relaxed font-light">
          <p>{dc.headCard.content}</p>
          <p>{dc.headCard.content2}</p>
        </div>

        <div className="flex gap-6 justify-center pt-8">
          <Button
            onClick={() => router.push('/write')}
            className="rounded-full px-8 py-6 text-base font-medium transition-all duration-500 hover:scale-105 shadow-lg"
          >
            {dc.headCard.button1}
          </Button>
          <Button
            variant="ghost"
            onClick={() => router.push('/letter')}
            className="rounded-full px-8 py-6 text-base font-medium text-muted-foreground hover:text-foreground hover:bg-accent"
          >
            {dc.headCard.button2}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default HeadCard;

