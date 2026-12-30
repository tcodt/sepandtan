"use client";

/**
 * Shared contact channel cards — icons for every subject.
 * Built from ResolvedSiteContact (Footer + Contact page stay in sync).
 */

import type { LucideIcon } from "lucide-react";
import {
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";

import type { ResolvedSiteContact } from "./keys";
import { formatSocialLabel } from "./resolve";

export type ContactChannel = {
  id: string;
  icon: LucideIcon;
  label: string;
  value: string;
  href: string | null;
  dir?: "ltr" | "rtl";
};

/** Always includes phone/email/address; social only when value exists */
export function buildContactChannels(
  contact: ResolvedSiteContact,
): ContactChannel[] {
  const channels: ContactChannel[] = [
    {
      id: "phone",
      icon: Phone,
      label: "تلفن",
      value: contact.phone,
      href: contact.phoneHref,
      dir: "ltr",
    },
    {
      id: "email",
      icon: Mail,
      label: "ایمیل",
      value: contact.email,
      href: contact.emailHref,
      dir: "ltr",
    },
  ];

  if (contact.instagramHref || contact.instagram) {
    channels.push({
      id: "instagram",
      icon: Instagram,
      label: "اینستاگرام",
      value: formatSocialLabel(contact.instagram, "instagram"),
      href: contact.instagramHref,
      dir: "ltr",
    });
  }

  if (contact.telegramHref || contact.telegram) {
    channels.push({
      id: "telegram",
      icon: Send,
      label: "تلگرام",
      value: formatSocialLabel(contact.telegram, "telegram"),
      href: contact.telegramHref,
      dir: "ltr",
    });
  }

  if (contact.whatsappHref || contact.whatsapp) {
    channels.push({
      id: "whatsapp",
      icon: MessageCircle,
      label: "واتساپ",
      value: formatSocialLabel(contact.whatsapp, "whatsapp"),
      href: contact.whatsappHref,
      dir: "ltr",
    });
  }

  channels.push({
    id: "address",
    icon: MapPin,
    label: "آدرس",
    value: contact.address,
    href: null,
  });

  return channels;
}
