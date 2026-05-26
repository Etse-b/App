import { JodelColor } from '../types';

export const COLOR_MAP: Record<JodelColor, {
  name: string;
  bg: string;
  hoverBg: string;
  gradient: string;
  text: string;
  border: string;
}> = {
  orange: {
    name: "Classic Orange",
    bg: "bg-amber-500",
    hoverBg: "hover:bg-amber-600",
    gradient: "from-amber-400 to-orange-500",
    text: "text-amber-50",
    border: "border-amber-600",
  },
  teal: {
    name: "Calm Teal",
    bg: "bg-teal-500",
    hoverBg: "hover:bg-teal-600",
    gradient: "from-teal-400 to-emerald-500",
    text: "text-teal-50",
    border: "border-teal-600",
  },
  coral: {
    name: "Sunset Coral",
    bg: "bg-rose-500",
    hoverBg: "hover:bg-rose-600",
    gradient: "from-rose-400 to-pink-500",
    text: "text-rose-50",
    border: "border-rose-600",
  },
  blue: {
    name: "Digital Sky",
    bg: "bg-sky-500",
    hoverBg: "hover:bg-sky-600",
    gradient: "from-sky-400 to-blue-500",
    text: "text-sky-50",
    border: "border-sky-600",
  },
  green: {
    name: "Mint Clover",
    bg: "bg-emerald-500",
    hoverBg: "hover:bg-emerald-600",
    gradient: "from-emerald-400 to-green-500",
    text: "text-emerald-50",
    border: "border-emerald-600",
  },
  yellow: {
    name: "Bright Mustard",
    bg: "bg-amber-400",
    hoverBg: "hover:bg-amber-500",
    gradient: "from-yellow-300 to-amber-400",
    text: "text-amber-950",
    border: "border-amber-500",
  },
  purple: {
    name: "Electric Violet",
    bg: "bg-indigo-500",
    hoverBg: "hover:bg-indigo-600",
    gradient: "from-indigo-400 to-purple-600",
    text: "text-indigo-50",
    border: "border-indigo-600",
  }
};

export const CHANNELS = [
  { tag: "#all", label: "All Feeds", desc: "Everything from your campus" },
  { tag: "#casual", label: "Casual Banter", desc: "Fun thoughts and chit-chat" },
  { tag: "#questions", label: "Questions", desc: "Need answers or study help?" },
  { tag: "#confessions", label: "Confessions", desc: "Speak your honest truth" },
  { tag: "#campus", label: "Campus Alert", desc: "Lost items, dogs, events" },
  { tag: "#gossip", label: "Local Gossip", desc: "Spicy rumors and observations" },
  { tag: "#ai-chat", label: "AI Playground", desc: "Talk directly with Gemini bot" }
];
