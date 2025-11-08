import { Zap, Shield, Layers, Rocket } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"

const features = [
  {
    icon: Zap,
    title: "Lightning Fast",
    description:
      "Deploy in seconds with our optimized infrastructure. Experience blazing-fast load times and instant updates.",
  },
  {
    icon: Shield,
    title: "Enterprise Security",
    description:
      "Bank-level encryption and compliance. Your data is protected with industry-leading security measures.",
  },
  {
    icon: Layers,
    title: "Seamless Integration",
    description: "Connect with your favorite tools and services. Works perfectly with your existing workflow.",
  },
  {
    icon: Rocket,
    title: "Scale Effortlessly",
    description: "From startup to enterprise, scale without limits. Handle millions of users with confidence.",
  },
]

export function Features() {
  return (
    <section id="features" className="border-b border-border/40 bg-background py-20 sm:py-32">
      <div className="container">
        <div className="mx-auto max-w-2xl text-center mb-16">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl mb-4 text-balance">
            Everything you need to succeed
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Powerful features designed to help your team ship faster and build better products.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <Card key={feature.title} className="border-border/40 bg-card/50 backdrop-blur">
              <CardContent className="pt-6">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
                  <feature.icon className="h-6 w-6 text-accent" />
                </div>
                <h3 className="mb-2 text-xl font-semibold text-card-foreground">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
