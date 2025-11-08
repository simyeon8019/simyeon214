import { Search, Smartphone, MessageSquare } from "lucide-react";

export function ProblemSection() {
  const problems = [
    {
      icon: Smartphone,
      title: "정보의 파편화",
      description: "앱마다 흩어진 맛집·숙소 정보",
    },
    {
      icon: Search,
      title: "키워드 검색의 한계",
      description: "'내 취향'을 이해 못 하는 검색",
    },
    {
      icon: MessageSquare,
      title: "광고성 정보 범람",
      description: "믿을 수 없는 후기들",
    },
  ];

  return (
    <section
      id="problem"
      className="py-20 px-4 md:px-6 lg:px-8 bg-gradient-to-b from-background to-muted/30"
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-foreground mt-8 mb-4 text-balance tracking-wide md:tracking-wider">
            여행 계획 세우기,
            <br />왜 이렇게 피곤할까?
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {problems.map((problem, index) => (
            <div
              key={index}
              className="bg-white rounded-3xl p-8 shadow-lg hover:shadow-xl transition-shadow"
            >
              <div
                className={
                  index === 0
                    ? "w-full h-32 rounded-2xl overflow-hidden mb-6 pl-1 pr-2 py-2 bg-white"
                    : index === 1 || index === 2
                    ? "w-full h-32 rounded-2xl overflow-hidden mb-6"
                    : "w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FFD166] to-[#FFD166]/50 flex items-center justify-center mb-6"
                }
              >
                {index === 0 ? (
                  <img
                    src="/phone-apps.svg"
                    alt="지도/맛집/지하철 앱이 표시된 휴대폰"
                    className="w-full h-full object-contain object-left"
                    loading="lazy"
                  />
                ) : index === 1 ? (
                  <img
                    src="https://images.unsplash.com/photo-1659631222920-4e085f98a4e0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080"
                    alt="검색 결과 화면(구글 스타일)"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : index === 2 ? (
                  <img
                    src="https://images.unsplash.com/photo-1719763031152-e9a4bcb12a3e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080"
                    alt="SNS 후기 화면"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <problem.icon className="w-8 h-8 text-white" />
                )}
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3">
                {problem.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {problem.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
