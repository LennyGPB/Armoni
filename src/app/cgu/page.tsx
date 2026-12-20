import type { Metadata } from "next";
import Link from "next/link";

import { Fact, LegalPage, Section } from "@/legal/legal-page";
import { PUBLISHER } from "@/site";

export const metadata: Metadata = { title: "Conditions d'utilisation" };

export default function Page() {
  return (
    <LegalPage title="Conditions d'utilisation">
      <Section title="L'app">
        <p>
          Armoni range ce que tu lui dis : budget, repas, sport, lecture, voyages, routines,
          sommeil, humeur. Elle est éditée par{" "}
          <Fact value={PUBLISHER.name} missing="nom de l'éditeur" />. En créant un compte, tu
          acceptes ces conditions.
        </p>
      </Section>
      <Section title="Ton compte">
        <p>
          Tu dois avoir au moins 15 ans. Garde ton mot de passe pour toi : ce qui est fait depuis
          ton compte est sous ta responsabilité. Tu peux{" "}
          <Link href="/supprimer-mon-compte">le supprimer</Link> à tout moment.
        </p>
      </Section>
      <Section title="L'IA peut se tromper">
        <p>
          Armoni s&apos;appuie sur une intelligence artificielle. Vérifie ce qui compte : un
          montant, une date, un ingrédient.
        </p>
        <p>
          <strong>Ce n&apos;est pas un avis médical, nutritionnel ou financier.</strong> En cas
          d&apos;allergie, lis toujours les étiquettes. Pour ta santé, parle à un professionnel.
        </p>
      </Section>
      <Section title="Ce qui n'est pas permis">
        <ul>
          <li>
            Utiliser l&apos;app pour quelque chose d&apos;illégal ou pour nuire à quelqu&apos;un.
          </li>
          <li>Essayer d&apos;accéder au compte d&apos;une autre personne.</li>
          <li>Surcharger ou détourner le service.</li>
        </ul>
        <p>Un compte qui ne respecte pas ces règles peut être fermé.</p>
      </Section>
      <Section title="Tes contenus">
        <p>
          Ce que tu écris reste à toi. Nous l&apos;utilisons seulement pour faire fonctionner
          l&apos;app, comme expliqué dans la <Link href="/confidentialite">confidentialité</Link>.
        </p>
      </Section>
      <Section title="Le service">
        <p>
          Nous faisons au mieux pour qu&apos;Armoni marche tout le temps, sans pouvoir le garantir.
          L&apos;app peut évoluer. Si ces conditions changent de façon importante, l&apos;app te le
          dira.
        </p>
        <p>
          Rien ici ne limite les droits que la loi te donne en tant que consommateur. Le droit
          français s&apos;applique.
        </p>
      </Section>
      <Section title="Contact">
        <p>
          <Fact value={PUBLISHER.email} missing="email de contact" />
        </p>
      </Section>
    </LegalPage>
  );
}
