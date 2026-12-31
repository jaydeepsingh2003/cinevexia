
'use client';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Play, LogOut, Settings, User, Users, UserSquare, Loader2, Save } from "lucide-react"
import { useUser, logout, updateUserProfile } from "@/firebase/auth/auth-client";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { allNavItems } from "./sidebar-nav";
import { useToast } from "@/hooks/use-toast";

const desktopLinks = allNavItems.filter(item => ['/', '/discover', '/tv', '/my-otts', '/playlists'].includes(item.href));

function DesktopNav() {
    const pathname = usePathname();

    return (
        <nav aria-label="Main navigation" className="hidden items-center gap-2 lg:flex">
            {desktopLinks.map(item => {
                const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href + '/'));
                return (
                    <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}
                        className={cn(
                            'relative inline-flex items-center gap-2 whitespace-nowrap px-3 py-2 text-sm font-bold tracking-wide transition-colors xl:px-4',
                            active ? 'text-white' : 'text-neutral-400 hover:text-white',
                        )}>
                        <item.icon className={cn('size-4 shrink-0', active ? 'text-[#e50914]' : '')} aria-hidden="true" />
                        <span>{item.label}</span>
                        {active && (
                            <span
                                aria-hidden="true"
                                className="absolute inset-x-3 -bottom-[11px] h-[2px] rounded-full bg-[#e50914] xl:inset-x-4"
                            />
                        )}
                    </Link>
                );
            })}
        </nav>
    );
}

export function Header() {
    const { user } = useUser();
    const router = useRouter();
    const { toast } = useToast();
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [newDisplayName, setNewDisplayName] = useState("");
    const [newPhotoURL, setNewPhotoURL] = useState("");
    const [isUpdating, setIsUpdating] = useState(false);

    useEffect(() => {
        if (user) {
            setNewDisplayName(user.displayName || "");
            setNewPhotoURL(user.photoURL || "");
        }
    }, [user]);

    const handleLogout = async () => {
        await logout();
        router.push('/');
    };

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;
        setIsUpdating(true);
        try {
            await updateUserProfile(user, { displayName: newDisplayName, photoURL: newPhotoURL });
            toast({ title: "Profile Updated", description: "Identity sync complete." });
            setIsSettingsOpen(false);
        } catch (error: any) {
            toast({ variant: "destructive", title: "Update Failed", description: error.message });
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <header className="fixed inset-x-0 top-0 z-50 h-16 border-b border-white/10 bg-black/95">
            <div className="cinema-container flex h-full items-center gap-4 sm:gap-8">
                <Link href="/" aria-label="Cinevexia home" className="flex shrink-0 items-center rounded-md">
                    <span className="font-headline text-lg md:text-2xl font-black uppercase tracking-[0.1em] text-white">
                        CINE<span className="text-[#e50914]">V</span>EXIA
                    </span>
                </Link>
                <DesktopNav />
                <div className="ml-auto flex shrink-0 items-center">
                    {user ? (
                        <div className="flex items-center">
                            <DropdownMenu modal={false}>
                                <DropdownMenuTrigger asChild>
                                    <button type="button" aria-label="Account menu" className="relative h-9 w-9 md:h-10 md:w-10 rounded-full focus:outline-none ring-1 ring-white/15 hover:ring-[#ff6672] transition-all overflow-hidden group active:scale-90 touch-none">
                                        <Avatar className="h-full w-full group-hover:scale-110 transition-transform">
                                            {user.photoURL && <AvatarImage src={user.photoURL} alt={user.displayName || 'User'} />}
                                            <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                                                {user.displayName?.charAt(0) || <User size={16}/>}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent className="w-64 glass-panel mt-2 border-white/10 p-2 shadow-[0_20px_50px_rgba(0,0,0,0.8)]" align="end" sideOffset={8}>
                                    <DropdownMenuLabel className="font-normal p-3">
                                        <div className="flex flex-col space-y-2">
                                            <div className="flex items-center gap-2">
                                                <p className="text-sm font-bold leading-none text-white">{user.displayName || 'Streamer'}</p>
                                            </div>
                                            <p className="text-[10px] leading-none text-muted-foreground truncate">{user.email}</p>
                                        </div>
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator className="bg-white/10 mx-2" />
                                    <DropdownMenuGroup className="space-y-1">
                                        <DropdownMenuItem asChild className="rounded-lg cursor-pointer focus:bg-primary/10 py-3 active:scale-95 transition-transform">
                                            <Link href={`/profile/${user.uid}`}>
                                                <User className="mr-3 h-4 w-4 text-primary" />
                                                <span className="text-[11px] font-black uppercase tracking-widest">My Profile</span>
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem 
                                            className="rounded-lg cursor-pointer focus:bg-primary/10 py-3 active:scale-95 transition-transform"
                                            onClick={() => setIsSettingsOpen(true)}
                                        >
                                            <Settings className="mr-3 h-4 w-4 text-primary" />
                                            <span className="text-[11px] font-black uppercase tracking-widest">Settings</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem asChild className="cursor-pointer py-2.5">
                                            <Link href="/people"><UserSquare className="mr-3 size-4" /> People</Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem asChild className="cursor-pointer py-2.5">
                                            <Link href="/social"><Users className="mr-3 size-4" /> Social</Link>
                                        </DropdownMenuItem>
                                    </DropdownMenuGroup>
                                    <DropdownMenuSeparator className="bg-white/10 mx-2" />
                                    <DropdownMenuItem onClick={handleLogout} className="rounded-lg text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer py-3 active:scale-95 transition-transform">
                                        <LogOut className="mr-3 h-4 w-4" />
                                        <span className="text-[11px] font-black uppercase tracking-widest">Logout</span>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    ) : null}
                </div>
            </div>

            <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
                <DialogContent className="glass-panel border-white/10 text-white rounded-[2rem] w-[calc(100%-2rem)] sm:max-w-md mx-auto overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-headline font-black uppercase tracking-tighter">Settings</DialogTitle>
                        <DialogDescription className="text-muted-foreground text-xs uppercase font-bold tracking-widest">Update your profile info.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleUpdateProfile} className="space-y-6 py-4">
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="name" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Display Name</Label>
                                <Input 
                                    id="name" 
                                    value={newDisplayName} 
                                    onChange={(e) => setNewDisplayName(e.target.value)}
                                    className="bg-white/5 border-white/10 h-14 rounded-xl focus:border-primary focus:ring-primary/20 transition-all font-bold"
                                    disabled={isUpdating}
                                    placeholder="Enter your name"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="photo" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Profile Photo URL</Label>
                                <Input 
                                    id="photo" 
                                    value={newPhotoURL} 
                                    onChange={(e) => setNewPhotoURL(e.target.value)}
                                    className="bg-white/5 border-white/10 h-14 rounded-xl focus:border-primary focus:ring-primary/20 transition-all font-bold"
                                    disabled={isUpdating}
                                    placeholder="https://example.com/photo.jpg"
                                />
                            </div>
                        </div>
                        <DialogFooter className="pt-4 flex flex-col sm:flex-col gap-3">
                            <Button 
                                type="submit" 
                                className="w-full h-14 bg-primary hover:bg-primary/90 rounded-xl font-black uppercase tracking-widest transition-all shadow-xl shadow-primary/20 active:scale-95"
                                disabled={isUpdating}
                            >
                                {isUpdating ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Save className="mr-2 h-5 w-5" />}
                                Save Changes
                            </Button>
                            <Button 
                                type="button"
                                variant="outline"
                                onClick={() => setIsSettingsOpen(false)}
                                className="w-full h-12 border-white/10 bg-white/5 rounded-xl font-black uppercase tracking-widest text-[10px] active:scale-95"
                            >
                                Cancel
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </header>
    )
}
