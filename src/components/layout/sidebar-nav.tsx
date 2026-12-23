
"use client"

import { Compass, Home, ListVideo, Users, Tv, UserSquare, User as UserIcon, Layers } from "lucide-react";

/**
 * Global Navigation Order.
 * Music module removed globally.
 * "My OTTs" repositioned to be the center node in mobile view.
 */
export const allNavItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/discover", label: "Discover", icon: Compass },
    { href: "/my-otts", label: "Services", icon: Layers },
    { href: "/tv", label: "TV shows", icon: Tv},
    { href: "/playlists", label: "Playlists", icon: ListVideo },
    { href: "/people", label: "People", icon: UserSquare},
    { href: "/social", label: "Social", icon: Users },
    { href: "/profile", label: "Profile", icon: UserIcon },
];

export const mobileNavItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/discover", label: "Discover", icon: Compass },
    { href: "/my-otts", label: "Services", icon: Layers }, // Mathematical Center
    { href: "/tv", label: "TV shows", icon: Tv },
    { href: "/playlists", label: "Playlists", icon: ListVideo },
];

export const desktopNavItems = allNavItems;
