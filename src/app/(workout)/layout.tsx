/** Séance de sport : plein écran, sans navigation, pensée pour être utilisée pendant l'effort. */
export default function WorkoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 pt-4 pb-8">
      {children}
    </main>
  );
}
