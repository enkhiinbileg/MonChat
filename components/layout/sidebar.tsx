"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
    Home,
    Users,
    MessageSquare,
    Zap,
    Settings,
    Bot,
    HelpCircle,
    ChevronDown,
    Plus,
    Search
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useApp } from "@/components/providers/app-provider";
import { useLanguage } from "@/components/providers/language-provider";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ModeToggle } from "@/components/theme-toggle";

interface SidebarProps {
    className?: string;
}

export function Sidebar({ className }: SidebarProps) {
    const pathname = usePathname();
    const { facebookPage, instagramAccount } = useApp();
    const { t, language, setLanguage } = useLanguage();

    const mainNavItems = [
        { title: t('nav.home'), href: "/dashboard", icon: Home },
        { title: t('nav.contacts'), href: "/contacts", icon: Users },
        { title: t('nav.automation'), href: "/automation", icon: Zap },
        { title: t('nav.ai'), href: "/ai", icon: Bot },
        { title: t('nav.liveChat'), href: "/live-chat", icon: MessageSquare, badge: 1 },
        { title: t('nav.settings'), href: "/settings", icon: Settings },
    ];

    const displayName = facebookPage?.name || instagramAccount?.name || "Memory Box";
    const displayImage = facebookPage?.pictureUrl || instagramAccount?.pictureUrl;
    const initials = displayName.substring(0, 2).toUpperCase();

    return (
        <div className={cn("flex h-screen w-[260px] flex-col border-r border-[#EBEBEB] bg-white text-[#354052] dark:bg-sidebar dark:border-sidebar-border dark:text-sidebar-foreground", className)}>
            {/* Logo Area */}
            <div className="flex h-16 items-center px-5 gap-2 justify-between">
                <div className="flex items-center gap-2">
                    {/* Simple Logo Icon */}
                    <div className="bg-black dark:bg-white dark:text-black text-white h-6 w-6 rounded-full flex items-center justify-center font-bold text-xs">M</div>
                    <span className="text-[22px] font-extrabold tracking-tighter text-[#1A1F2B] dark:text-white">MonChat</span>
                </div>
            </div>

            {/* Account Switcher */}
            <div className="px-3 mb-4">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <div className="flex items-center gap-3 px-2 py-1.5 rounded-lg hover:bg-[#F6F7F9] dark:hover:bg-sidebar-accent cursor-pointer transition-colors border border-transparent hover:border-[#DFE2E6] dark:hover:border-sidebar-border group">
                            <Avatar className="h-8 w-8 border border-gray-100 ring-1 ring-black/5 dark:border-sidebar-border">
                                <AvatarImage src={displayImage} />
                                <AvatarFallback className="bg-zinc-800 text-[10px] text-white font-bold uppercase tracking-wider">{initials}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 overflow-hidden">
                                <div className="flex items-center gap-2">
                                    <p className="truncate text-[14px] font-bold text-[#1A1F2B] dark:text-white">{displayName}</p>
                                </div>
                                <span className="text-[9px] font-bold bg-[#E7E9EC] text-[#5D6B82] px-1.5 py-[1px] rounded-[3px] uppercase tracking-wide inline-block mt-0.5 dark:bg-sidebar-accent dark:text-gray-400">{t('sidebar.freePlan')}</span>
                            </div>
                            <ChevronDown className="h-4 w-4 text-[#8792A2] group-hover:text-[#1A1F2B] dark:group-hover:text-white transition-colors" />
                        </div>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-[240px] p-2 rounded-xl shadow-xl border-[#EBEBEB] dark:border-sidebar-border dark:bg-sidebar">
                        <div className="relative mb-2">
                            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#8792A2]" />
                            <Input
                                placeholder={t('sidebar.search')}
                                className="pl-8 h-8 text-xs bg-[#F6F7F9] border-none focus-visible:ring-1 focus-visible:ring-[#008CFF] dark:bg-sidebar-accent dark:text-white"
                            />
                        </div>

                        <div className="max-h-[300px] overflow-y-auto">
                            <DropdownMenuItem className="flex items-center gap-3 p-2 rounded-lg cursor-pointer focus:bg-[#F6F7F9] dark:focus:bg-sidebar-accent">
                                <Avatar className="h-7 w-7 border border-gray-100 dark:border-sidebar-border">
                                    <AvatarImage src={displayImage} />
                                    <AvatarFallback className="bg-zinc-800 text-[9px] text-white font-bold">{initials}</AvatarFallback>
                                </Avatar>
                                <span className="text-sm font-bold text-[#1A1F2B] dark:text-white truncate">{displayName}</span>
                            </DropdownMenuItem>
                        </div>

                        <DropdownMenuSeparator className="my-2 bg-[#EBEBEB] dark:bg-sidebar-border" />

                        <Link href="/settings">
                            <DropdownMenuItem className="flex items-center gap-3 p-2 rounded-lg cursor-pointer focus:bg-[#E5F4FF] dark:focus:bg-sidebar-accent/50 text-[#008CFF] font-bold py-3 group">
                                <div className="h-7 w-7 rounded-full border-2 border-dashed border-[#008CFF]/30 flex items-center justify-center group-hover:bg-[#008CFF]/5 transition-colors">
                                    <Plus className="h-4 w-4 text-[#008CFF]" strokeWidth={3} />
                                </div>
                                <span className="text-sm">{t('sidebar.addAccount')}</span>
                            </DropdownMenuItem>
                        </Link>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            {/* Navigation */}
            <ScrollArea className="flex-1 px-3">
                <nav className="grid gap-1">
                    {mainNavItems.map((item, index) => {
                        const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
                        return (
                            <Link
                                key={index}
                                href={item.href}
                                className={cn(
                                    "flex items-center gap-3 rounded-md px-3 py-2 text-[14px] font-semibold transition-all relative group",
                                    isActive
                                        ? "text-[#008CFF] bg-[#E5F4FF] dark:bg-sidebar-accent dark:text-[#008CFF]"
                                        : "text-[#5D6B82] hover:bg-[#F6F7F9] hover:text-[#1A1F2B] dark:text-gray-400 dark:hover:bg-sidebar-accent dark:hover:text-white"
                                )}
                            >
                                <item.icon className={cn("h-[18px] w-[18px]", isActive ? "text-[#008CFF]" : "text-[#8792A2] group-hover:text-[#5D6B82] dark:group-hover:text-white")} strokeWidth={2.5} />
                                {item.title}
                                {item.badge && (
                                    <span className="absolute right-2 bg-[#008CFF] text-white text-[10px] font-bold h-5 w-5 flex items-center justify-center rounded-full shadow-sm">
                                        {item.badge}
                                    </span>
                                )}
                            </Link>
                        )
                    })}
                </nav>
            </ScrollArea>

            {/* Bottom Section */}
            <div className="mt-auto px-4 pb-6 pt-4 border-t border-transparent space-y-5">

                {/* Language & Theme Switcher */}
                <div className="flex items-center gap-2">
                    <div className="flex-1 flex items-center gap-2 bg-[#F6F7F9] p-1 rounded-lg dark:bg-sidebar-accent">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setLanguage('mn')}
                            className={cn("flex-1 h-7 text-xs font-bold rounded-md", language === 'mn' ? "bg-white text-[#1A1F2B] shadow-sm dark:bg-sidebar dark:text-white" : "text-[#5D6B82] hover:text-[#1A1F2B] dark:text-gray-400 dark:hover:text-white")}
                        >
                            MN
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setLanguage('en')}
                            className={cn("flex-1 h-7 text-xs font-bold rounded-md", language === 'en' ? "bg-white text-[#1A1F2B] shadow-sm dark:bg-sidebar dark:text-white" : "text-[#5D6B82] hover:text-[#1A1F2B] dark:text-gray-400 dark:hover:text-white")}
                        >
                            EN
                        </Button>
                    </div>
                    <ModeToggle />
                </div>

                {/* Profile & Help Links */}
                <div className="space-y-1">
                    <Link href="/profile" className="flex items-center gap-3 px-2 py-1.5 rounded-md text-[#5D6B82] hover:bg-[#F6F7F9] hover:text-[#1A1F2B] transition-colors dark:text-gray-400 dark:hover:bg-sidebar-accent dark:hover:text-white">
                        <div className="h-5 w-5 rounded-full bg-[#FF5722] flex items-center justify-center text-white text-[10px] font-bold">M</div>
                        <span className="text-[14px] font-medium">{t('sidebar.myProfile')}</span>
                    </Link>
                    <Link href="/help" className="flex items-center gap-3 px-2 py-1.5 rounded-md text-[#5D6B82] hover:bg-[#F6F7F9] hover:text-[#1A1F2B] transition-colors dark:text-gray-400 dark:hover:bg-sidebar-accent dark:hover:text-white">
                        <HelpCircle className="h-5 w-5 text-[#8792A2] dark:text-gray-500" strokeWidth={2} />
                        <span className="text-[14px] font-medium">{t('sidebar.help')}</span>
                    </Link>
                </div>


            </div>
        </div >
    );
}
