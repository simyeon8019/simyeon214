import { YeodamHeader } from "@/components/yeodam-header";
import { YeodamFooter } from "@/components/yeodam-footer";

export default function AttractionsPage() {
  return (
    <div className="min-h-screen">
      <YeodamHeader />
      <main className="max-w-6xl mx-auto px-4 py-24">
        <h1 className="text-3xl md:text-4xl font-bold mb-4">관광시설</h1>
        <p className="text-muted-foreground">준비 중인 페이지입니다.</p>
      </main>
      <YeodamFooter />
    </div>
  );
}
