import { addLetter } from "@/lib/letters";
import { useRouter } from "next/navigation";
import { React, useState } from "react";
import { loadWeather } from "@/hooks/useWeather";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import dc from "@/lib/DataConfig";
import { Send, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

const Submit = ({
  setShowLetter,
  onDevelopmentEnv,
  setShow,
  setData,
  data,
  setAvailable,
  available,
  customRender 
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();


  const handleSubmit = () => {
    // Validation logic tailored for the new form
    if (!data.title || data.title.length < 2) {
        toast.error("Vui lòng nhập tiêu đề (ít nhất 2 ký tự)");
        return;
    }
    if (!data.name || data.name.length < 2) {
        toast.error("Vui lòng nhập tên của cậu (ít nhất 2 ký tự)");
        return;
    }
    // Check rich text content length stripping HTML tags approx
    const strippedContent = data.message ? data.message.replace(/<[^>]*>?/gm, '') : "";
    if (strippedContent.length < 10) {
        toast.error("Hãy viết dài hơn một chút nhé (ít nhất 10 ký tự)");
        return;
    }

    // Match DB check constraints (name 50, title 100, content 5000)
    if (data.name.length > 50 || data.title.length > 100 || (data.message || "").length > 5000) {
        toast.error("이름은 50자, 제목은 100자, 본문은 5000자 이하로 써 주세요");
        return;
    }
    
    submitForm();
  };

  const submitForm = async () => {
    setIsSubmitting(true);
    const toastId = toast.loading("Đang gửi thư...");

    // Weather at writing time (null if the API is unavailable: the letter is still saved)
    const weather = await loadWeather();

    // Save to Supabase so the letter is shared across browsers.
    // supabase-js returns { data, error } instead of throwing.
    const { error: dbError } = await addLetter({
      author_name: data.name,
      title: data.title,
      content: data.message,
      weather_emoji: weather?.emoji ?? null,
    });
    if (dbError) {
      console.error("Failed to save letter:", dbError.message);
      toast.error("편지 저장에 실패했어요. 잠시 후 다시 시도해 주세요.", { id: toastId });
      setIsSubmitting(false);
      return;
    }

    toast.success("Đã gửi thư thành công! Cảm ơn cậu", { id: toastId });

    // Clear the form so the next letter starts empty (no one-letter-per-browser limit)
    setData({ title: "", name: "", role: "", message: "" });
    setIsSubmitting(false);
    //scroll to top, smooth
    window.scrollTo({ top: 0, behavior: "smooth" });
    
    // REDIRECT TO LETTER PAGE
    setTimeout(() => {
        router.push("/letter");
    }, 1000); // Wait a bit for toast to show
  };
  
  // Custom Render Logic
  if (customRender) {
      return customRender({ handleSubmit, isSubmitting });
  }

  if (!available) return null;

  return (
    <div className="w-full pb-20">
      <div className="relative overflow-hidden rounded-2xl bg-zinc-900/50 border border-white/5">
        <div className="grid md:grid-cols-2 gap-0">
          <div className="h-64 md:h-auto relative group">
             <img 
               src={dc.submit.image} 
               alt="Submit" 
               className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80 group-hover:opacity-100"
             />
             <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors duration-500" />
          </div>
          
          <div className="p-8 md:p-12 flex flex-col justify-center space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3 text-white mb-2">
                <CheckCircle2 className="w-6 h-6" />
                <h3 className="font-serif text-3xl font-bold">{dc.submit.title}</h3>
              </div>
              <p className="text-zinc-400">{dc.submit.subheader}</p>
            </div>
            
            <div className="space-y-4 text-zinc-300 leading-relaxed font-light">
              <p>{dc.submit.content}</p>
              <p>{dc.submit.content2}</p>
            </div>

            <div className="flex gap-4 pt-4">
              <Button 
                variant="outline" 
                onClick={()=>{window.scrollTo({ top: 750, behavior: "smooth" })}}
                disabled={isSubmitting}
                className="flex-1 border-white/10 hover:bg-white/5 text-zinc-300"
              >
                Xem lại
              </Button>
              <Button 
                onClick={() => handleSubmit()}
                disabled={isSubmitting}
                className="flex-1 bg-white text-black hover:bg-zinc-200"
              >
                <Send className="w-4 h-4 mr-2" />
                {isSubmitting ? "Đang gửi..." : dc.submit.button}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Submit;