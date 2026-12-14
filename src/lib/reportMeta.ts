import type { LucideIcon } from "lucide-react";
import { GraduationCap, HandHeart, Users } from "lucide-react";

/** UI-only metadata for the three report kinds (data shape is unchanged). */
export type ReportType = "sunday-school" | "parish" | "small-group";

export const REPORT_META: Record<
  ReportType,
  {
    label: string;
    icon: LucideIcon;
    badge: "brand" | "sage" | "warn";
    tone: "brand" | "sage" | "warn";
    href: string;
  }
> = {
  "sunday-school": {
    label: "주일학교",
    icon: GraduationCap,
    badge: "brand",
    tone: "brand",
    href: "/report/sunday-school",
  },
  parish: {
    label: "교구",
    icon: Users,
    badge: "sage",
    tone: "sage",
    href: "/report/parish",
  },
  "small-group": {
    label: "소그룹",
    icon: HandHeart,
    badge: "warn",
    tone: "warn",
    href: "/report/small-group",
  },
};

export const REPORT_TYPE_ORDER: ReportType[] = ["sunday-school", "parish", "small-group"];
