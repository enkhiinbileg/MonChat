"use client";

import { Button } from "@/components/ui/button";
import { Folder, FileCode, Plus, Search, MoreHorizontal, PenSquare, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useAutomation } from "@/components/providers/automation-context";
import { useLanguage } from "@/components/providers/language-provider";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AutomationPage() {
    const { flows, createFlow, deleteFlow } = useAutomation();
    const router = useRouter();
    const { t } = useLanguage();

    const handleNewFlow = () => {
        const id = createFlow(t('automation.builder.untitled'));
        router.push(`/automation/flow/${id}`);
    };

    const handleDelete = (e: React.MouseEvent, id: string) => {
        e.preventDefault();
        e.stopPropagation();
        if (confirm(t('automation.dashboard.deleteConfirm'))) {
            deleteFlow(id);
        }
    };

    return (
        <div className="flex flex-col h-full bg-slate-50 dark:bg-background min-h-screen">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b bg-white dark:bg-card dark:border-white/10 sticky top-0 z-10">
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">{t('automation.dashboard.title')}</h1>
                <Button onClick={handleNewFlow} className="bg-blue-600 hover:bg-blue-700 text-white dark:hover:bg-blue-800">
                    <Plus className="mr-2 h-4 w-4" />
                    {t('automation.dashboard.newFlow')}
                </Button>
            </div>

            <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
                {/* Search & Folders */}
                <div className="flex items-center space-x-4">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                        <Input
                            type="search"
                            placeholder={t('automation.dashboard.searchPlaceholder')}
                            className="pl-9 bg-white dark:bg-card dark:text-white border-slate-200 dark:border-white/10"
                        />
                    </div>
                </div>

                {/* Mock Folders */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-white dark:bg-card border border-slate-200 dark:border-white/10 rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer flex items-center space-x-3">
                        <Folder className="h-10 w-10 text-blue-500 fill-blue-50 dark:fill-blue-900/20" />
                        <div>
                            <h3 className="font-medium text-slate-900 dark:text-white">{t('automation.dashboard.mockFolders.greeting')}</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{t('automation.dashboard.mockFolders.flowCount')}</p>
                        </div>
                    </div>
                    <div className="p-4 bg-white dark:bg-card border border-slate-200 dark:border-white/10 rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer flex items-center space-x-3">
                        <Folder className="h-10 w-10 text-blue-500 fill-blue-50 dark:fill-blue-900/20" />
                        <div>
                            <h3 className="font-medium text-slate-900 dark:text-white">{t('automation.dashboard.mockFolders.mainReply')}</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{t('automation.dashboard.mockFolders.flowCount')}</p>
                        </div>
                    </div>
                </div>

                {/* Flows List */}
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white pt-4">{t('automation.dashboard.allFlows')} ({flows.length})</h2>
                <div className="bg-white dark:bg-card border border-slate-200 dark:border-white/10 rounded-lg overflow-hidden shadow-sm">
                    {flows.length === 0 ? (
                        <div className="p-8 text-center text-slate-500 dark:text-slate-400">
                            {t('automation.dashboard.emptyState')}
                        </div>
                    ) : (
                        flows.map((flow) => (
                            <Link href={`/automation/flow/${flow.id}`} key={flow.id} className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-white/5 last:border-0 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors group">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center shrink-0">
                                        <FileCode className="h-5 w-5 text-green-600 dark:text-green-400" />
                                    </div>
                                    <div>
                                        <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{flow.name}</div>
                                        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                                            <span>{t('automation.dashboard.status.active')}</span>
                                            <span>•</span>
                                            <span>{flow.nodes.length} {t('automation.dashboard.status.steps')}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <div className="text-xs text-slate-400 dark:text-slate-500">
                                        {t('automation.dashboard.status.edited')}: {new Date(flow.updatedAt).toLocaleDateString()}
                                    </div>
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 dark:hover:bg-white/10">
                                            <PenSquare className="h-4 w-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 dark:hover:bg-red-900/20" onClick={(e) => handleDelete(e, flow.id)}>
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </Link>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
