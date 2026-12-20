import { Brain } from "@/hero/brain";
import { AppleIcon, PlayIcon } from "@/hero/icons";
import { LiquidButton } from "@/hero/liquid-button";
import { LegalNav } from "@/legal/legal-nav";
import { STORES } from "@/site";

export default function Home() {
  return (
    <div className="flex min-h-svh flex-col overflow-x-clip pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <header className="px-6 pt-5 wide:px-[5vw] wide:pt-[min(1.5rem,3svh)]">
        <p className="font-display text-2xl font-semibold tracking-tight wide:-ml-[0.02em]">
          Armoni
        </p>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center wide:flex-row wide:justify-between wide:gap-4 wide:pr-[2vw] wide:pl-[5vw]">
        <div className="order-2 w-full max-w-xl px-5 text-center wide:order-1 wide:w-auto wide:max-w-none wide:min-w-0 wide:flex-1 wide:px-0 wide:text-left">
          <h1 className="title rise font-display leading-[0.95] font-semibold tracking-[-0.045em]">
            {/* Alignement optique : le T dépasse un peu à gauche, car son pied est en retrait. */}
            <span className="block wide:-ml-[0.115em]">Ton second</span>{" "}
            <span className="block wide:-ml-[0.024em]">cerveau.</span>
          </h1>
          <p className="rise mt-4 text-lg text-soft [animation-delay:120ms] sm:text-2xl wide:mt-[2svh] wide:-ml-[0.08em] wide:text-[clamp(1.05rem,1.6vw,1.6rem)]">
            Dis-lui tout, il range.
          </p>
          <div className="rise @container mt-6 [animation-delay:240ms] wide:mt-[4svh] wide:max-w-[30rem]">
            <div className="flex gap-2.5 max-[359px]:flex-col wide:gap-3">
              <LiquidButton href={STORES.ios} store="App Store" icon={<AppleIcon />} />
              <LiquidButton href={STORES.android} store="Google Play" icon={<PlayIcon />} quiet />
            </div>
          </div>
        </div>
        <Brain className="scene order-1 shrink-0 wide:order-2" />
      </main>

      <LegalNav className="justify-center wide:justify-start" />
    </div>
  );
}
