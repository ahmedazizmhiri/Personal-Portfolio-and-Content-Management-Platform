import { navLinks } from "@/constants/portfolio";

/** Code-owned routes. Labels, order and visibility come from the CMS. */
export const primaryNavigation = navLinks.map((link) => ({ ...link }));
