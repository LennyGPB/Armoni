import { redirect } from "next/navigation";

/** Les réglages vivent désormais dans le profil. */
export default function SettingsPage() {
  redirect("/profile");
}
