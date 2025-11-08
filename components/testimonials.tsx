import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

const testimonials = [
  {
    quote:
      "StreamLine has transformed how we build and deploy. We've reduced our deployment time by 80% and our team is more productive than ever.",
    author: "Sarah Chen",
    role: "CTO at TechCorp",
    avatar: "/professional-woman-diverse.png",
    initials: "SC",
  },
  {
    quote:
      "The best investment we've made this year. The platform is intuitive, powerful, and the support team is incredible.",
    author: "Michael Rodriguez",
    role: "Lead Developer at StartupXYZ",
    avatar: "/professional-man.jpg",
    initials: "MR",
  },
  {
    quote:
      "We migrated our entire infrastructure to StreamLine and haven't looked back. It's simply the best platform for modern web development.",
    author: "Emily Watson",
    role: "VP Engineering at ScaleUp",
    avatar: "/professional-woman-glasses.png",
    initials: "EW",
  },
]

export function Testimonials() {
  return (
    <section id="testimonials" className="border-b border-border/40 bg-muted/30 py-20 sm:py-32">
      <div className="container">
        <div className="mx-auto max-w-2xl text-center mb-16">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl mb-4 text-balance">
            Loved by developers worldwide
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Join thousands of teams who trust StreamLine to power their applications.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((testimonial) => (
            <Card key={testimonial.author} className="border-border/40 bg-card">
              <CardContent className="pt-6">
                <p className="mb-6 text-card-foreground leading-relaxed">"{testimonial.quote}"</p>
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={testimonial.avatar || "/placeholder.svg"} alt={testimonial.author} />
                    <AvatarFallback>{testimonial.initials}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-card-foreground">{testimonial.author}</p>
                    <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
