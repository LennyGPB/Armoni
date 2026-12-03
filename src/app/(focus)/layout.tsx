/** Écrans plein cadre, sans navigation : connexion, vérification, onboarding. */
export default function FocusLayout({ children }: LayoutProps<"/">) {
  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-5 py-12"
    >
      {children}
    </main>
  );
}
