import {
  Search, Bell, LayoutGrid, ShieldCheck, Users, UserSearch, HeartHandshake,
  BarChart3, Home, Info, Phone, Camera, AlertTriangle, Check, X, Clock,
  MapPin, FileText, Globe, Menu, LogOut, Link2, Eye, Scale, ArrowRight,
  Heart, ChevronDown, ChevronLeft, ChevronRight, Mail, Send, Settings,
  List, Building2, User, Star, HelpCircle, Sparkles, Save, Trash2, Plus,
  Filter, RefreshCw, ExternalLink,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type IconProps = { className?: string };

function wrap(Icon: LucideIcon) {
  return function Wrapped({ className = "w-5 h-5" }: IconProps) {
    return <Icon className={className} strokeWidth={2} aria-hidden="true" />;
  };
}

/* Logo: navy rounded square, teal location pin with a white heart inside. */
export const LogoMark = ({ className = "w-9 h-9" }: IconProps) => (
  <svg className={className} viewBox="0 0 64 64" aria-hidden="true" role="img">
    <rect width="64" height="64" rx="14" fill="#102A43" />
    <path d="M32 52S18 39.5 18 28a14 14 0 0 1 28 0c0 11.5-14 24-14 24Z" fill="none" stroke="#0F9D8A" strokeWidth="4" strokeLinejoin="round" />
    <path d="M32 35.5s-6.5-4-6.5-8.2A3.6 3.6 0 0 1 32 24.6a3.6 3.6 0 0 1 6.5 2.7c0 4.2-6.5 8.2-6.5 8.2Z" fill="#ffffff" />
  </svg>
);

export const IconSearch = wrap(Search);
export const IconBell = wrap(Bell);
export const IconGrid = wrap(LayoutGrid);
export const IconShield = wrap(ShieldCheck);
export const IconUsers = wrap(Users);
export const IconUserSearch = wrap(UserSearch);
export const IconHandHeart = wrap(HeartHandshake);
export const IconChart = wrap(BarChart3);
export const IconHome = wrap(Home);
export const IconInfo = wrap(Info);
export const IconPhone = wrap(Phone);
export const IconCamera = wrap(Camera);
export const IconAlert = wrap(AlertTriangle);
export const IconCheck = wrap(Check);
export const IconX = wrap(X);
export const IconClock = wrap(Clock);
export const IconPin = wrap(MapPin);
export const IconFile = wrap(FileText);
export const IconGlobe = wrap(Globe);
export const IconMenu = wrap(Menu);
export const IconLogout = wrap(LogOut);
export const IconLink = wrap(Link2);
export const IconEye = wrap(Eye);
export const IconScale = wrap(Scale);
export const IconArrow = wrap(ArrowRight);

/* Extra icons for v2 pages/layouts. */
export const IconHeart = wrap(Heart);
export const IconChevronDown = wrap(ChevronDown);
export const IconChevronLeft = wrap(ChevronLeft);
export const IconChevronRight = wrap(ChevronRight);
export const IconMail = wrap(Mail);
export const IconMapPin = wrap(MapPin);
export const IconSend = wrap(Send);
export const IconSettings = wrap(Settings);
export const IconList = wrap(List);
export const IconBuilding = wrap(Building2);
export const IconUser = wrap(User);
export const IconStar = wrap(Star);
export const IconHelp = wrap(HelpCircle);
export const IconSparkles = wrap(Sparkles);
export const IconSave = wrap(Save);
export const IconTrash = wrap(Trash2);
export const IconPlus = wrap(Plus);
export const IconFilter = wrap(Filter);
export const IconRefresh = wrap(RefreshCw);
export const IconExternal = wrap(ExternalLink);
