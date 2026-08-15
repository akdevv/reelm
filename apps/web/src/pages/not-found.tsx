import { Link } from "react-router";
import { LuArrowLeft } from "react-icons/lu";
import Totem from "@/components/common/illustrations/totem";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    // 13rem = page pt-6 + navbar h-14 + its mb-12 + page pb-20, so this fills
    // whatever height is left and centres in it.
    <section className="flex min-h-[calc(100dvh-13rem)] flex-col items-center justify-center py-8 text-center">
      <Totem />

      <h1 className="mt-6 max-w-[14ch] font-display text-5xl leading-[0.98] font-normal text-ink sm:text-6xl">
        Still spinning<span className="text-accent-text">.</span>
      </h1>

      <p className="mt-4 max-w-[32ch] text-[15px] leading-relaxed text-balance text-ink-2">
        Somewhere between a dream and a typo. Probably the typo.
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
        <Button asChild>
          <Link to="/archive">
            <LuArrowLeft size={14} />
            Go to archive
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link to="/">Go home</Link>
        </Button>
      </div>
    </section>
  );
}
