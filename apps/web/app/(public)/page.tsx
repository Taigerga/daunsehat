import { CatalogPreview } from "@/components/landing/catalog-preview"
import { CtaSection } from "@/components/landing/cta-section"
import { FaqPreview } from "@/components/landing/faq-preview"
import { FeatureBento } from "@/components/landing/feature-bento"
import { Hero } from "@/components/landing/hero"
import { HowItWorks } from "@/components/landing/how-it-works"

export default function HomePage() {
  return (
    <div className="pb-8">
      <Hero />
      <HowItWorks />
      <FeatureBento />
      <CatalogPreview />
      <FaqPreview />
      <CtaSection />
    </div>
  )
}
