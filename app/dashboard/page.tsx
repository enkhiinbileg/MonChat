"use client";

import {
    Card,
    CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    Zap,
    AlertTriangle,
    ArrowRight,
    X
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/components/providers/app-provider";
import { useLanguage } from "@/components/providers/language-provider";

export default function DashboardPage() {
    const [showBanner, setShowBanner] = useState(true);
    const { connectedChannels, contactsCount } = useApp();
    const { t } = useLanguage();

    return (
        <div className="flex flex-col font-sans bg-white dark:bg-background min-h-screen pb-10">
            {/* Warning Banner */}
            <div className="bg-[#FF5722] text-white px-6 py-2.5 flex items-center justify-center gap-2 text-[14px] font-medium tracking-tight shadow-sm relative z-10">
                <AlertTriangle className="h-4 w-4 fill-white text-[#FF5722]" />
                <span>{t('dashboard.warning.limit')}</span>
                <Link href="/billing" className="underline hover:text-white/90 font-semibold decoration-1 underline-offset-2">{t('dashboard.warning.renew')}</Link>
            </div>

            <div className="px-10 py-8 max-w-[1240px] mx-auto w-full space-y-8">
                {/* Header */}
                <div>
                    <h1 className="text-[26px] font-extrabold text-[#1A1F2B] dark:text-white tracking-tight">{t('dashboard.title')}</h1>
                </div>

                {/* TikTok Banner */}
                {showBanner && (
                    <div className="bg-[#111111] text-white rounded-xl p-0 flex items-center justify-between relative overflow-hidden shadow-sm h-[100px]">
                        <div className="flex items-center gap-5 px-8 relative z-10 h-full">
                            {/* TikTok Icon Stand-in */}
                            <div className="h-10 w-10 flex items-center justify-center">
                                <svg width="40" height="40" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M19.5895 6.68653C19.5895 7.68987 20.4029 8.5032 21.4062 8.5032V11.8365C18.6679 11.8365 16.3245 9.94987 15.6829 7.42987H15.6262V16.8999C15.6262 19.3365 13.6395 21.3232 11.2029 21.3232C8.76621 21.3232 6.77954 19.3365 6.77954 16.8999C6.77954 14.4632 8.76621 12.4765 11.2029 12.4765C11.6662 12.4765 12.1129 12.5532 12.5329 12.6932V9.16987C12.1029 9.06653 11.6612 9.0132 11.2029 9.0132C6.84954 9.0132 3.32121 12.5415 3.32121 16.8999C3.32121 21.2582 6.84954 24.7865 11.2029 24.7865C15.5562 24.7865 19.0845 21.2582 19.0845 16.8999V12.7232C20.6679 13.8565 22.5645 14.5299 24.6129 14.5299V11.1965C22.6029 11.1965 20.8412 10.3399 19.5895 8.9732V6.68653Z" transform="translate(-3.32 -6.68)" />
                                </svg>
                            </div>
                            <div>
                                <h2 className="text-[17px] font-bold leading-tight">TikTok × MonChat. Now we're talking</h2>
                                <p className="text-[#9CA3AF] text-[13px] mt-0.5">Discover new opportunities for your audience in TikTok</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-4 pr-12 relative z-10">
                            <Button className="bg-[#24E5AF] hover:bg-[#1FD19F] text-[#111111] font-extrabold text-[13px] rounded-full px-6 h-9 transition-transform hover:scale-105">
                                Discover <ArrowRight className="ml-1.5 h-3.5 w-3.5" strokeWidth={3} />
                            </Button>
                        </div>

                        <button onClick={() => setShowBanner(false)} className="absolute top-3 right-3 text-white/50 hover:text-white">
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                {/* Greeting Section */}
                <div className="pt-2 pb-4">
                    <h1 className="text-[44px] font-black text-[#1A1F2B] dark:text-white tracking-[-0.02em] leading-tight mb-3">{t('dashboard.greeting')}</h1>
                    <div className="flex items-center gap-3 text-[#5D6B82] dark:text-gray-400 font-semibold text-[15px]">
                        <span className={connectedChannels.length > 0 ? "text-[#1A1F2B] dark:text-white" : ""}>
                            {connectedChannels.length} {t('dashboard.stats.connected')}
                        </span>
                        <span className="w-1 h-1 bg-[#CBD5E1] rounded-full"></span>
                        <span className="text-[#1A1F2B] dark:text-white">{contactsCount}</span> {t('dashboard.stats.contacts')}
                        <Link href="/insights" className="text-[#008CFF] hover:underline ml-1">{t('dashboard.stats.insights')}</Link>
                    </div>
                </div>

                {/* Start Here Section */}
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-[22px] font-bold text-[#1A1F2B] dark:text-white tracking-tight">{t('dashboard.start.title')}</h2>
                        <Link href="/templates" className="text-[#008CFF] font-bold text-[14px] hover:underline">{t('dashboard.start.explore')}</Link>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Card 1 - Popular */}
                        <div className="rounded-xl p-6 bg-white dark:bg-card flex flex-col justify-between h-[280px] cursor-pointer group shadow-[0_2px_8px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] transition-shadow border border-transparent hover:border-black/5 dark:hover:border-white/10 relative overflow-hidden">
                            <div className="relative z-10">
                                <h3 className="text-[18px] font-bold text-[#1A1F2B] dark:text-white mb-2 group-hover:text-[#008CFF] transition-colors leading-tight">{t('dashboard.cards.autodm.title')}</h3>
                                <p className="text-[#5D6B82] dark:text-gray-400 text-[14px] leading-relaxed">{t('dashboard.cards.autodm.desc')}</p>
                            </div>
                            <div className="flex items-center justify-between mt-4 relative z-10">
                                <div className="flex items-center gap-2 text-[#8792A2] text-[11px] font-bold uppercase tracking-wide">
                                    <Zap className="h-3 w-3 fill-[#8792A2]" />
                                    {t('dashboard.cards.quickAuto')}
                                </div>
                                <span className="bg-[#FFC107] text-[#705204] text-[10px] font-bold px-2 py-0.5 rounded-[4px] uppercase tracking-wider">{t('dashboard.cards.popular')}</span>
                            </div>
                        </div>

                        {/* Card 2 */}
                        <div className="rounded-xl p-6 bg-white dark:bg-card flex flex-col justify-between h-[280px] cursor-pointer group shadow-[0_2px_8px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] transition-shadow border border-transparent hover:border-black/5 dark:hover:border-white/10 relative overflow-hidden">
                            <div className="relative z-10">
                                <h3 className="text-[18px] font-bold text-[#1A1F2B] dark:text-white mb-2 group-hover:text-[#008CFF] transition-colors leading-tight">{t('dashboard.cards.stories.title')}</h3>
                                <p className="text-[#5D6B82] dark:text-gray-400 text-[14px] leading-relaxed">{t('dashboard.cards.stories.desc')}</p>
                            </div>
                            <div className="flex items-center justify-between mt-4 relative z-10">
                                <div className="flex items-center gap-2 text-[#8792A2] text-[11px] font-bold uppercase tracking-wide">
                                    <Zap className="h-3 w-3 fill-[#8792A2]" />
                                    {t('dashboard.cards.quickAuto')}
                                </div>
                            </div>
                        </div>

                        {/* Card 3 */}
                        <div className="rounded-xl p-6 bg-white dark:bg-card flex flex-col justify-between h-[280px] cursor-pointer group shadow-[0_2px_8px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] transition-shadow border border-transparent hover:border-black/5 dark:hover:border-white/10 relative overflow-hidden">
                            <div className="relative z-10">
                                <h3 className="text-[18px] font-bold text-[#1A1F2B] dark:text-white mb-2 group-hover:text-[#008CFF] transition-colors leading-tight">{t('dashboard.cards.followers.title')}</h3>
                                <p className="text-[#5D6B82] dark:text-gray-400 text-[14px] leading-relaxed">{t('dashboard.cards.followers.desc')}</p>
                            </div>
                            <div className="flex items-center justify-between mt-4 relative z-10">
                                <div className="flex items-center gap-2 text-[#8792A2] text-[11px] font-bold uppercase tracking-wide">
                                    <Zap className="h-3 w-3 fill-[#8792A2]" />
                                    {t('dashboard.cards.quickAuto')}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Growth Goals Section Placeholder */}
                <div className="pt-8 opacity-60 pointer-events-none">
                    <h2 className="text-[22px] font-bold text-[#1A1F2B] dark:text-white mb-5 tracking-tight">{t('dashboard.growth')}</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="h-40 bg-[#F6F7F9] dark:bg-muted rounded-xl border border-dashed border-slate-300 dark:border-white/10"></div>
                        <div className="h-40 bg-[#F6F7F9] dark:bg-muted rounded-xl border border-dashed border-slate-300 dark:border-white/10"></div>
                        <div className="h-40 bg-[#F6F7F9] dark:bg-muted rounded-xl border border-dashed border-slate-300 dark:border-white/10"></div>
                    </div>
                </div>
            </div>
        </div>
    );
}
