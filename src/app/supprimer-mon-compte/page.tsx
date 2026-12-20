import type { Metadata } from "next";

import { Fact, LegalPage, Section } from "@/legal/legal-page";
import { PUBLISHER } from "@/site";

export const metadata: Metadata = { title: "Supprimer mon compte" };

export default function Page() {
  return (
    <LegalPage title="Supprimer mon compte">
      <Section title="Dans l'app">
        <ol>
          <li>Ouvre ton profil.</li>
          <li>Tout en bas, touche « Supprimer mon compte ».</li>
          <li>Confirme. C&apos;est immédiat et définitif.</li>
        </ol>
      </Section>
      <Section title="Sans l'app">
        <p>
          Écris à <Fact value={PUBLISHER.email} missing="email de contact" /> depuis l&apos;adresse
          de ton compte. Il est supprimé sous 30 jours.
        </p>
      </Section>
      <Section title="Ce qui est effacé">
        <p>
          Ton compte, ton profil, tes notes et tout ce que tu as rangé dans les modules. Si tu
          partages repas et courses avec quelqu&apos;un, cette personne garde sa copie.
        </p>
        <p>
          Il reste seulement des mesures techniques sans lien avec toi (durée et coût des appels à
          l&apos;IA).
        </p>
      </Section>
    </LegalPage>
  );
}
