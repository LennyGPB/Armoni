"use client";

import { useFormStatus } from "react-dom";

import { Button, type ButtonProps } from "./button";

/** Bouton de formulaire : points animés pendant l'envoi (Server Action). */
export function SubmitButton(props: Omit<ButtonProps, "type" | "loading">) {
  const { pending } = useFormStatus();
  return <Button type="submit" loading={pending} {...props} />;
}
