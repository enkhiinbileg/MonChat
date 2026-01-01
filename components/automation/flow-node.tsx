"use client";

import { FlowNode, NodeType } from "@/components/providers/automation-context";
import { MessageSquare, Zap, Clock, GripVertical, Image as ImageIcon, GitBranch, Type } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/providers/language-provider";

interface FlowNodeProps {
    node: FlowNode;
    selected: boolean;
    onSelect: (id: string) => void;
    onEdit: (id: string) => void;
    onMouseDown: (e: React.MouseEvent, id: string) => void;
    onConnectStart?: (e: React.MouseEvent, nodeId: string, handleType: 'source' | 'target', handleId?: string) => void;
    onConnectEnd?: (e: React.MouseEvent, nodeId: string) => void;
}

export function FlowNodeComponent({ node, selected, onSelect, onEdit, onMouseDown, onConnectStart, onConnectEnd }: FlowNodeProps) {
    const { t } = useLanguage();

    const getIcon = () => {
        switch (node.type) {
            case 'trigger': return <Zap className="w-4 h-4 text-amber-500" />;
            case 'message': return <MessageSquare className="w-4 h-4 text-blue-500" />;
            case 'delay': return <Clock className="w-4 h-4 text-purple-500" />;
            case 'image': return <ImageIcon className="w-4 h-4 text-pink-500" />;
            case 'condition': return <GitBranch className="w-4 h-4 text-orange-500" />;
            case 'action': return <Zap className="w-4 h-4 text-yellow-500" />;
            case 'user_input': return <Type className="w-4 h-4 text-green-500" />;
        }
    };

    const getTitle = () => {
        switch (node.type) {
            case 'trigger': return t('automation.nodes.trigger.title');
            case 'message': return t('automation.nodes.message.title');
            case 'delay': return t('automation.nodes.delay.title');
            case 'image': return t('automation.nodes.image.title');
            case 'condition': return t('automation.nodes.condition.title');
            case 'action': return t('automation.nodes.action.title');
            case 'user_input': return t('automation.nodes.userInput.title');
        }
    };

    const getContent = () => {
        if (node.type === 'trigger') return (
            <div className="text-xs text-slate-500">
                {node.data.keywords && node.data.keywords.length > 0
                    ? `${t('automation.nodes.trigger.keywords')}: ${node.data.keywords.join(", ")}`
                    : t('automation.nodes.trigger.notSet')}
            </div>
        );
        if (node.type === 'message') return (
            <div className="flex flex-col gap-2">
                <div className="text-xs text-slate-500 line-clamp-2">
                    {node.data.text || t('automation.nodes.message.placeholder')}
                </div>
                {node.data.buttons && node.data.buttons.length > 0 && (
                    <div className="flex flex-col gap-1 mt-1">
                        {node.data.buttons.map(btn => (
                            <div key={btn.id} className="relative group/btn">
                                <div className="w-full py-1.5 px-3 bg-white border border-blue-200 text-blue-500 text-xs font-medium rounded text-center shadow-sm">
                                    {btn.label}
                                </div>
                                {/* Button Handle */}
                                <div
                                    className="absolute -right-4 top-1/2 -translate-y-1/2 w-3 h-3 bg-blue-500 rounded-full cursor-crosshair hover:scale-125 transition-transform"
                                    onMouseDown={(e) => {
                                        e.stopPropagation();
                                        onConnectStart?.(e, node.id, 'source', btn.id);
                                    }}
                                    title={t('automation.nodes.tooltips.connectButton')}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
        if (node.type === 'delay') return (
            <div className="text-xs text-slate-500">
                {node.data.delaySeconds || 3} {t('automation.nodes.delay.wait')}
            </div>
        );
        if (node.type === 'image') return (
            <div className="w-full h-32 bg-slate-100 rounded-lg flex items-center justify-center overflow-hidden">
                {node.data.mediaUrl ? (
                    <img src={node.data.mediaUrl} alt="Uploaded" className="w-full h-full object-cover" />
                ) : (
                    <div className="text-xs text-slate-400">{t('automation.nodes.image.noImage')}</div>
                )}
            </div>
        );
        if (node.type === 'condition') return (
            <div className="flex flex-col gap-2">
                <div className="text-xs font-medium text-slate-700">
                    {t('automation.nodes.condition.if')} <span className="text-orange-600">{node.data.condition?.variable || 'Var'}</span> {node.data.condition?.operator || '=='} <span className="text-blue-600">{node.data.condition?.value || 'Val'}</span>
                </div>
                <div className="flex flex-col gap-2 mt-2">
                    {/* True Path */}
                    <div className="relative bg-green-50 border border-green-200 rounded px-2 py-1 text-xs text-green-700 font-medium">
                        {t('automation.nodes.condition.true')}
                        <div
                            className="absolute -right-4 top-1/2 -translate-y-1/2 w-3 h-3 bg-green-500 rounded-full cursor-crosshair hover:scale-125 transition-transform"
                            onMouseDown={(e) => {
                                e.stopPropagation();
                                onConnectStart?.(e, node.id, 'source', 'true');
                            }}
                            title={t('automation.nodes.tooltips.truePath')}
                        />
                    </div>
                    {/* False Path */}
                    <div className="relative bg-red-50 border border-red-200 rounded px-2 py-1 text-xs text-red-700 font-medium">
                        {t('automation.nodes.condition.false')}
                        <div
                            className="absolute -right-4 top-1/2 -translate-y-1/2 w-3 h-3 bg-red-500 rounded-full cursor-crosshair hover:scale-125 transition-transform"
                            onMouseDown={(e) => {
                                e.stopPropagation();
                                onConnectStart?.(e, node.id, 'source', 'false');
                            }}
                            title={t('automation.nodes.tooltips.falsePath')}
                        />
                    </div>
                </div>
            </div>
        );
        if (node.type === 'action') return (
            <div className="text-xs text-slate-500">
                <span className="font-bold text-yellow-600 uppercase mr-1">
                    {node.data.action?.type === 'add_tag' ? 'TAG+' : node.data.action?.type === 'remove_tag' ? 'TAG-' : 'SET'}
                </span>
                {node.data.action?.fieldName ? `${node.data.action.fieldName} = ` : ''}
                {node.data.action?.value || t('automation.nodes.action.notSet')}
            </div>
        );
        if (node.type === 'user_input') return (
            <div className="flex flex-col gap-1">
                <div className="text-[10px] text-zinc-400 font-bold uppercase">{t('automation.nodes.userInput.saveTo')}: {node.data.userInput?.variable || t('automation.nodes.userInput.none')}</div>
                <div className="text-xs text-slate-500 line-clamp-1 italic">
                    "{node.data.text || t('automation.nodes.userInput.placeholder')}"
                </div>
            </div>
        );
        return null;
    };

    return (
        <div
            className={cn(
                "absolute w-[280px] bg-white dark:bg-zinc-900 rounded-xl shadow-sm border-2 select-none group will-change-transform transition-colors",
                selected ? "border-blue-500 shadow-md ring-2 ring-blue-100 dark:ring-blue-900/30" : "border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700"
            )}
            style={{
                transform: `translate3d(${node.position.x}px, ${node.position.y}px, 0)`,
            }}
            onMouseDown={(e) => onMouseDown(e, node.id)}
        // Removed onClick from here to prevent accidental selection during drag
        >
            {/* Header */}
            <div className="flex items-center gap-3 p-3 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/50 rounded-t-xl transition-colors">
                <div className="cursor-grab active:cursor-grabbing text-slate-300 dark:text-zinc-600 hover:text-slate-500 dark:hover:text-zinc-400 transition-colors">
                    <GripVertical className="w-4 h-4" />
                </div>
                <div
                    className="flex items-center gap-2 font-semibold text-sm text-slate-700 dark:text-zinc-200 flex-1 cursor-pointer"
                    onClick={(e) => { e.stopPropagation(); onEdit(node.id); }}
                >
                    {getIcon()}
                    <span>{node.data.label || getTitle()}</span>
                </div>
            </div>

            {/* Content */}
            <div
                className="p-4 bg-white dark:bg-zinc-900 rounded-b-xl relative cursor-pointer transition-colors"
                onClick={(e) => { e.stopPropagation(); onEdit(node.id); }}
            >
                {getContent()}

                {/* Connection Points (Fixed at 50px from top for consistent alignment) */}
                {node.type !== 'trigger' && (
                    <div
                        className="absolute -left-3 top-[50px] -translate-y-1/2 w-6 h-6 bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-600 rounded-full flex items-center justify-center hover:border-blue-500 dark:hover:border-blue-500 transition-colors cursor-crosshair z-10"
                        onMouseUp={(e) => {
                            e.stopPropagation();
                            onConnectEnd?.(e, node.id);
                        }}
                    >
                        <div className="w-2 h-2 bg-slate-300 dark:bg-zinc-600 rounded-full pointer-events-none" />
                    </div>
                )}
                {node.type !== 'condition' && (
                    <div
                        className="absolute -right-3 top-[50px] -translate-y-1/2 w-6 h-6 bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-600 rounded-full flex items-center justify-center hover:border-blue-500 dark:hover:border-blue-500 transition-colors cursor-crosshair z-10"
                        onMouseDown={(e) => {
                            e.stopPropagation();
                            onConnectStart?.(e, node.id, 'source');
                        }}
                    >
                        <div className="w-2 h-2 bg-slate-300 dark:bg-zinc-600 rounded-full pointer-events-none" />
                    </div>
                )}
            </div>
        </div >
    );
}
