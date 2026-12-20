import type { Metadata } from "next";
import Link from "next/link";

import { Fact, LegalPage, Section } from "@/legal/legal-page";
import { PUBLISHER } from "@/site";

export const metadata: Metadata = { title: "Confidentialité" };

export default function Page() {
  return (
    <LegalPage title="Confidentialité">
      <Section title="En bref">
        <ul>
          <li>Tes données servent à faire marcher l&apos;app, rien d&apos;autre.</li>
          <li>Pas de publicité, pas de revente.</li>
          <li>Tu effaces tout quand tu veux, depuis l&apos;app.</li>
          <li>Ce site n&apos;utilise ni cookie ni mesure d&apos;audience.</li>
        </ul>
      </Section>
      <Section title="Qui est responsable">
        <p>
          <Fact value={PUBLISHER.name} missing="nom de l'éditeur" />, joignable à{" "}
          <Fact value={PUBLISHER.email} missing="email de contact" />.
        </p>
      </Section>
      <Section title="Ce que l'app garde">
        <ul>
          <li>
            <strong>Ton compte :</strong> email, nom, mot de passe haché (illisible, même pour
            nous), langue et fuseau horaire.
          </li>
          <li>
            <strong>Ce que tu lui dis :</strong> tes notes, tes questions et ce qui en est tiré
            (dépenses, repas, séances, lectures, voyages, tâches, habitudes).
          </li>
          <li>
            <strong>Des informations sensibles, si tu les donnes :</strong> humeur, sommeil,
            allergies. Rien ne t&apos;y oblige : elles sont traitées parce que tu choisis de les
            écrire.
          </li>
        </ul>
        <p>
          Les photos sont analysées puis oubliées : nous ne les enregistrons jamais. Ta voix est
          transcrite par le service de dictée de ton téléphone ; nous ne recevons que le texte.
        </p>
      </Section>
      <Section title="Pourquoi">
        <p>
          Pour te fournir le service que tu demandes en créant un compte (contrat), avec ton
          consentement pour les informations sensibles, et pour protéger l&apos;app des abus
          (intérêt légitime).
        </p>
      </Section>
      <Section title="Qui nous aide">
        <ul>
          <li>
            <strong>Anthropic</strong> (États-Unis) : l&apos;IA qui comprend tes notes, tes photos
            et tes questions. Elle reçoit ce qu&apos;il faut pour te répondre.
          </li>
          <li>
            <strong>Neon</strong> (région Europe centrale) : la base de données.
          </li>
          <li>
            <strong>Railway</strong> (région Amsterdam) : le serveur.
          </li>
          <li>
            <strong>Google</strong> : seulement si tu te connectes avec ton compte Google.
          </li>
          <li>
            <strong>Google Books, Open Library, Frankfurter</strong> : recherche de livres et taux
            de change, sans ton nom ni ton email.
          </li>
        </ul>
        <p>
          Certains sont des entreprises américaines : des données peuvent être traitées hors
          d&apos;Europe, dans le cadre prévu par le RGPD.
        </p>
      </Section>
      <Section title="Combien de temps">
        <p>
          Tant que ton compte existe. Quand tu le{" "}
          <Link href="/supprimer-mon-compte">supprimes</Link>, tout est effacé ; les sauvegardes
          techniques disparaissent ensuite d&apos;elles-mêmes.
        </p>
      </Section>
      <Section title="Tes droits">
        <p>
          Tu peux demander à voir, corriger, récupérer ou effacer tes données, t&apos;opposer à leur
          usage ou retirer ton accord : écris à{" "}
          <Fact value={PUBLISHER.email} missing="email de contact" />. Si la réponse ne te convient
          pas, tu peux saisir la <a href="https://www.cnil.fr">CNIL</a>.
        </p>
      </Section>
      <Section title="Sécurité">
        <p>
          Les échanges sont chiffrés, et chaque compte ne voit que ses propres données. Repas et
          courses ne sont partagés que si tu invites quelqu&apos;un.
        </p>
      </Section>
    </LegalPage>
  );
}
