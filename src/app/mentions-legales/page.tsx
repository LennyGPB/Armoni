import type { Metadata } from "next";

import { Fact, LegalPage, Section } from "@/legal/legal-page";
import { PUBLISHER } from "@/site";

export const metadata: Metadata = { title: "Mentions légales" };

export default function Page() {
  return (
    <LegalPage title="Mentions légales">
      <Section title="Éditeur">
        <p>
          <Fact value={PUBLISHER.name} missing="nom ou société, et numéro SIREN s'il y en a un" />
          <br />
          <Fact value={PUBLISHER.address} missing="adresse" />
          <br />
          <Fact value={PUBLISHER.email} missing="email de contact" />
        </p>
      </Section>
      <Section title="Hébergement">
        <p>
          Ce site : <Fact value={PUBLISHER.host} missing="hébergeur du site, nom et adresse" />
        </p>
        <p>
          L&apos;app : serveur chez Railway (région Amsterdam), base de données chez Neon (région
          Europe centrale).
        </p>
      </Section>
      <Section title="Propriété">
        <p>
          Le nom Armoni, le logo, les textes et le design appartiennent à l&apos;éditeur. Merci de
          ne pas les réutiliser sans accord.
        </p>
        <p>App Store est une marque d&apos;Apple Inc. Google Play est une marque de Google LLC.</p>
      </Section>
    </LegalPage>
  );
}
