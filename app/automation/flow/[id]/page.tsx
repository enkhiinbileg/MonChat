"use client";

import React, { useEffect, useRef, useState, useMemo } from "react";
import { useAutomation, Flow, FlowNode } from "@/components/providers/automation-context";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    ChevronLeft,
    Save,
    Play,
    Plus,
    ChevronDown,
    Edit,
    MessageSquare,
    Image as ImageIcon,
    Clock,
    X,
    GitBranch,
    ChevronRight,
    RefreshCw,
    Wrench,
    Trash2,
    Zap,
    Type,
    Check,
    Loader2,
    Undo2,
    Redo2
} from 'lucide-react';
import { FlowNodeComponent } from "@/components/automation/flow-node";
import { PreviewSimulator } from "@/components/automation/preview-simulator";
import { useLanguage } from "@/components/providers/language-provider";

export default function FlowBuilderPage() {
    const params = useParams();
    const router = useRouter();
    const { getFlow, updateFlow, saveFlow } = useAutomation();
    const { t } = useLanguage();

    // Canvas State
    const [flow, setFlow] = useState<Flow | null>(null);
    const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [drawingEdge, setDrawingEdge] = useState<{ startNodeId: string; sourceHandle?: string; current: { x: number; y: number } } | null>(null);
    const [viewport, setViewport] = useState({ x: 0, y: 0, zoom: 1 });
    const [isPanning, setIsPanning] = useState(false);
    const lastMousePosRef = useRef({ x: 0, y: 0 });
    const dragOffsetRef = useRef({ x: 0, y: 0 });
    const viewportRef = useRef({ x: 0, y: 0, zoom: 1 });
    const [isSpacePressed, setIsSpacePressed] = useState(false);

    // Preview State
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);

    // Publish State
    const [publishStatus, setPublishStatus] = useState<'idle' | 'loading' | 'success'>('idle');

    // Undo/Redo History
    const [history, setHistory] = useState<Flow[]>([]);
    const [future, setFuture] = useState<Flow[]>([]);
    const MAX_HISTORY = 50;

    const pushToHistory = (flowToSave: Flow) => {
        if (!flowToSave) return;
        setHistory(prev => {
            const updated = [...prev, JSON.parse(JSON.stringify(flowToSave))]; // Deep clone current
            if (updated.length > MAX_HISTORY) updated.shift();
            return updated;
        });
        setFuture([]); // Clear future on new action
    };

    const undo = () => {
        if (history.length === 0 || !flow) return;
        const previous = history[history.length - 1];
        const newHistory = history.slice(0, -1);

        setFuture(prev => [JSON.parse(JSON.stringify(flow)), ...prev]);
        setHistory(newHistory);
        setFlow(previous);
        saveFlow(previous);
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
    };

    const redo = () => {
        if (future.length === 0 || !flow) return;
        const next = future[0];
        const newFuture = future.slice(1);

        setHistory(prev => [...prev, JSON.parse(JSON.stringify(flow))]);
        setFuture(newFuture);
        setFlow(next);
        saveFlow(next);
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
    };

    const containerRef = useRef<HTMLDivElement>(null);

    // Helper: Screen to Canvas Coordinates
    const screenToCanvas = (clientX: number, clientY: number) => {
        if (!containerRef.current) return { x: 0, y: 0 };
        const rect = containerRef.current.getBoundingClientRect();
        return {
            x: (clientX - rect.left - viewport.x) / viewport.zoom,
            y: (clientY - rect.top - viewport.y) / viewport.zoom
        };
    };

    // Global Keyboard Listeners for Spacebar AND Delete
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Undo/Redo Shortcuts
            if (e.ctrlKey || e.metaKey) {
                if (e.key === 'z') {
                    e.preventDefault();
                    if (e.shiftKey) redo();
                    else undo();
                } else if (e.key === 'y') {
                    e.preventDefault();
                    redo();
                } else if (e.key === 'l') {
                    e.preventDefault();
                    autoLayout();
                }
            }

            if (e.code === 'Space' && !e.repeat) {
                setIsSpacePressed(true);
            }
            if ((e.key === 'Delete' || e.key === 'Backspace') && selectedEdgeId) {
                // Delete selected Edge
                setFlow(prev => {
                    if (!prev) return null;
                    pushToHistory(prev); // Push current before delete
                    const newFlow = {
                        ...prev,
                        edges: prev.edges.filter(edge => edge.id !== selectedEdgeId)
                    };
                    saveFlow(newFlow);
                    return newFlow;
                });
                setSelectedEdgeId(null);
            }
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.code === 'Space') {
                setIsSpacePressed(false);
                setIsPanning(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [selectedEdgeId]); // Depend on selectedEdgeId

    // Initial Load
    useEffect(() => {
        if (params?.id) {
            const f = getFlow(params.id as string);
            if (f) {
                setFlow(f);
            } else {
                // Redirect if not found (or wait for context to load)
                // console.warn("Flow not found");
            }
        }
    }, [params?.id, getFlow]);

    // Drag Logic
    const handleMouseDown = (e: React.MouseEvent, nodeId?: string) => {
        // Pan Start (Space + Click or Middle Click)
        if (e.button === 1 || isSpacePressed) {
            setIsPanning(true);
            setIsSidebarOpen(false); // Close sidebar when panning
            lastMousePosRef.current = { x: e.clientX, y: e.clientY };
            setSelectedEdgeId(null);
            return;
        }

        setSelectedEdgeId(null);
        if (!flow || !nodeId) {
            setIsSidebarOpen(false); // Close sidebar when clicking canvas
            setSelectedNodeId(null);
            return;
        }
        const node = flow.nodes.find(n => n.id === nodeId);
        if (node) {
            e.stopPropagation(); // Stop pan if clicking node
            setIsDragging(true);
            setSelectedNodeId(nodeId); // Restore immediate selection for dragging

            // Capture initial position to verify movement later
            (window as any)._dragStartPos = { x: node.position.x, y: node.position.y };
            (window as any)._preDragFlow = JSON.parse(JSON.stringify(flow));

            const canvasPos = screenToCanvas(e.clientX, e.clientY);
            // Calculate offset relative to node
            dragOffsetRef.current = {
                x: canvasPos.x - node.position.x,
                y: canvasPos.y - node.position.y
            };
        }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        // Pan Logic
        if (isPanning) {
            const dx = e.clientX - lastMousePosRef.current.x;
            const dy = e.clientY - lastMousePosRef.current.y;
            setViewport(prev => {
                const next = { ...prev, x: prev.x + dx, y: prev.y + dy };
                viewportRef.current = next;
                return next;
            });
            lastMousePosRef.current = { x: e.clientX, y: e.clientY };
            return;
        }

        const canvasPos = screenToCanvas(e.clientX, e.clientY);

        if (isDragging && selectedNodeId && flow) {
            const newX = canvasPos.x - dragOffsetRef.current.x;
            const newY = canvasPos.y - dragOffsetRef.current.y;

            // Immediate UI update only for the flow state
            setFlow(prev => {
                if (!prev) return null;
                return {
                    ...prev,
                    nodes: prev.nodes.map(n =>
                        n.id === selectedNodeId
                            ? { ...n, position: { x: newX, y: newY } }
                            : n
                    )
                };
            });
        }

        if (drawingEdge) {
            setDrawingEdge({
                ...drawingEdge,
                current: {
                    x: canvasPos.x,
                    y: canvasPos.y
                }
            });
        }
    };

    const handleMouseUp = () => {
        if (isDragging) {
            setIsDragging(false);
            if (flow && selectedNodeId) {
                const node = flow.nodes.find(n => n.id === selectedNodeId);
                const startPos = (window as any)._dragStartPos;
                const preDragFlow = (window as any)._preDragFlow;

                if (node && startPos && preDragFlow) {
                    const moved = Math.abs(node.position.x - startPos.x) > 1 || Math.abs(node.position.y - startPos.y) > 1;
                    if (moved) {
                        pushToHistory(preDragFlow);
                        saveFlow(flow);
                    }
                }
            }
            delete (window as any)._dragStartPos;
            delete (window as any)._preDragFlow;
        }

        if (drawingEdge) {
            setDrawingEdge(null);
        }
        setIsPanning(false); // Stop panning on mouse up
    };

    // Zoom Logic
    const handleWheel = (e: React.WheelEvent) => {
        e.preventDefault(); // Prevent page scroll
        const zoomSensitivity = 0.001;
        const newZoom = Math.min(Math.max(viewport.zoom - e.deltaY * zoomSensitivity, 0.1), 3);

        // Zoom around mouse cursor
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) {
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            const worldX = (mouseX - viewport.x) / viewport.zoom;
            const worldY = (mouseY - viewport.y) / viewport.zoom;

            const newViewportX = mouseX - worldX * newZoom;
            const newViewportY = mouseY - worldY * newZoom;

            setViewport({ x: newViewportX, y: newViewportY, zoom: newZoom });
        } else {
            setViewport(prev => ({ ...prev, zoom: newZoom }));
        }
    };

    // Connection Logic
    const handleConnectStart = (e: React.MouseEvent, nodeId: string, type: 'source' | 'target', handleId?: string) => {
        // Prevent drag start
        e.stopPropagation();

        // Only start from source
        if (type !== 'source') return;

        const canvasPos = screenToCanvas(e.clientX, e.clientY);

        setDrawingEdge({
            startNodeId: nodeId,
            sourceHandle: handleId,
            current: {
                x: canvasPos.x,
                y: canvasPos.y
            }
        });
    };

    const handleConnectEnd = (e: React.MouseEvent, targetNodeId: string) => {
        e.stopPropagation();

        if (!drawingEdge || !flow) return;
        if (drawingEdge.startNodeId === targetNodeId) return; // Self connection check

        // Check for existing connection
        const exists = flow.edges?.some(edge =>
            edge.source === drawingEdge.startNodeId && edge.target === targetNodeId
        );
        if (exists) {
            setDrawingEdge(null);
            return;
        }

        const newEdge = {
            id: crypto.randomUUID(),
            source: drawingEdge.startNodeId,
            target: targetNodeId,
            sourceHandle: drawingEdge.sourceHandle
        };

        pushToHistory(flow);

        const updatedFlow = {
            ...flow,
            edges: [...(flow.edges || []), newEdge]
        };

        setFlow(updatedFlow);
        saveFlow(updatedFlow);
        setDrawingEdge(null);
    };

    // Memoized Node Anchors (to prevent jitter and unnecessary recalculations)
    const nodeAnchors = useMemo(() => {
        const anchors: Record<string, { source: { x: number, y: number }, target: { x: number, y: number }, buttons: Record<string, { x: number, y: number }> }> = {};
        if (!flow) return anchors;

        flow.nodes.forEach(node => {
            const yOffset = 50;
            const rightX = node.position.x + 280;
            const leftX = node.position.x;
            const centerY = node.position.y + yOffset;

            anchors[node.id] = {
                source: { x: rightX, y: centerY },
                target: { x: leftX, y: centerY },
                buttons: {}
            };

            if (node.data.buttons) {
                node.data.buttons.forEach((b: any, btnIndex: number) => {
                    const buttonsStartY = 90;
                    anchors[node.id].buttons[b.id] = {
                        x: rightX,
                        y: node.position.y + buttonsStartY + (btnIndex * 34) + 10
                    };
                });
            }
        });
        return anchors;
    }, [flow?.nodes]);

    // Helper for Bezier Curve
    const getBezierPath = (startX: number, startY: number, endX: number, endY: number) => {
        const dist = Math.abs(endX - startX);
        const controlOffset = Math.max(dist * 0.5, 50);
        return `M ${startX} ${startY} C ${startX + controlOffset} ${startY}, ${endX - controlOffset} ${endY}, ${endX} ${endY}`;
    };

    // Helper to get Node anchors (Now uses memoized values)
    const getNodeAnchor = (nodeId: string, type: 'source' | 'target', handleId?: string) => {
        const anchor = nodeAnchors[nodeId];
        if (!anchor) return { x: 0, y: 0 };

        if (type === 'target') return anchor.target;
        if (handleId && anchor.buttons[handleId]) return anchor.buttons[handleId];
        return anchor.source;
    };

    // Node Ops
    const autoLayout = () => {
        if (!flow) return;
        pushToHistory(flow);

        const nodes = [...flow.nodes];
        const edges = [...flow.edges];

        // 1. Identify layers using BFS
        const layers: Map<string, number> = new Map();
        const rootNodes = nodes.filter(n => n.type === 'trigger');

        const queue: { id: string; level: number }[] = rootNodes.map(n => ({ id: n.id, level: 0 }));
        const visited: Set<string> = new Set();

        while (queue.length > 0) {
            const { id, level } = queue.shift()!;
            if (visited.has(id)) continue;
            visited.add(id);

            layers.set(id, Math.max(layers.get(id) || 0, level));

            const children = edges.filter(e => e.source === id).map(e => e.target);
            for (const childId of children) {
                queue.push({ id: childId, level: level + 1 });
            }
        }

        nodes.forEach(n => {
            if (!layers.has(n.id)) layers.set(n.id, 0);
        });

        // 2. Assign positions
        const levelGroups: Map<number, string[]> = new Map();
        layers.forEach((level, id) => {
            if (!levelGroups.has(level)) levelGroups.set(level, []);
            levelGroups.get(level)!.push(id);
        });

        const newNodes = nodes.map(node => {
            const level = layers.get(node.id) || 0;
            const levelNodes = levelGroups.get(level) || [];
            const index = levelNodes.indexOf(node.id);

            return {
                ...node,
                position: {
                    x: level * 400 + 50,
                    y: index * 280 + 100
                }
            };
        });

        const updatedFlow = { ...flow, nodes: newNodes };
        setFlow(updatedFlow);
        saveFlow(updatedFlow);

        // Center view on the new layout
        if (newNodes.length > 0) {
            const minX = Math.min(...newNodes.map(n => n.position.x));
            const minY = Math.min(...newNodes.map(n => n.position.y));
            const maxX = Math.max(...newNodes.map(n => n.position.x)) + 300;
            const maxY = Math.max(...newNodes.map(n => n.position.y)) + 200;

            const centerX = (minX + maxX) / 2;
            const centerY = (minY + maxY) / 2;

            if (containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect();
                setViewport({
                    x: rect.width / 2 - centerX * 0.7,
                    y: rect.height / 2 - centerY * 0.7,
                    zoom: 0.7
                });
            }
        }
    };

    const addNode = (type: FlowNode['type'], position?: { x: number, y: number }) => {
        if (!flow) return;
        const newNode: FlowNode = {
            id: crypto.randomUUID(),
            type,
            // Use provided position or Center of viewport
            position: position || {
                x: (-viewport.x + 300) / viewport.zoom,
                y: (-viewport.y + 300) / viewport.zoom
            },
            data: { label: t(`automation.nodes.${type}.title`), text: '' }
        };
        pushToHistory(flow);
        const updatedFlow = { ...flow, nodes: [...flow.nodes, newNode] };
        setFlow(updatedFlow);
        saveFlow(updatedFlow);
        setSelectedNodeId(newNode.id);
    };

    // Drag & Drop Logic
    const onDragStart = (event: React.DragEvent, nodeType: FlowNode['type']) => {
        event.dataTransfer.setData('application/reactflow', nodeType);
        event.dataTransfer.effectAllowed = 'move';
    };

    const onDragOver = (event: React.DragEvent) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    };

    const onDrop = (event: React.DragEvent) => {
        event.preventDefault();

        const type = event.dataTransfer.getData('application/reactflow') as FlowNode['type'];

        // check if the dropped element is valid
        if (typeof type === 'undefined' || !type) {
            return;
        }

        const position = screenToCanvas(event.clientX, event.clientY);
        addNode(type, position);
    };

    // Property Editor Updates
    const updateSelectedNode = (data: any, skipHistory: boolean = false) => {
        if (!flow || !selectedNodeId) return;
        if (!skipHistory) pushToHistory(flow);
        const updatedFlow = {
            ...flow,
            nodes: flow.nodes.map(n =>
                n.id === selectedNodeId ? { ...n, data: { ...n.data, ...data } } : n
            )
        };
        setFlow(updatedFlow);
        saveFlow(updatedFlow);
    };

    if (!flow) return <div className="flex items-center justify-center h-screen">{t('contacts.loading')}</div>;

    const selectedNode = flow.nodes.find(n => n.id === selectedNodeId);

    const handlePublish = async () => {
        if (!flow) return;

        setPublishStatus('loading');
        // Fake delay for slick feel
        await new Promise(r => setTimeout(r, 800));

        saveFlow(flow);

        setPublishStatus('success');
        setTimeout(() => {
            setPublishStatus('idle');
        }, 2000);
    };

    return (
        <div className="flex flex-col h-screen bg-[#F0F2F5] dark:bg-zinc-950 overflow-hidden transition-colors"
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
        >
            {/* Header */}
            <div className="h-16 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between px-6 shrink-0 z-20 shadow-sm transition-colors">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => router.push('/automation')}>
                        <ChevronLeft className="w-5 h-5 text-zinc-500" />
                    </Button>
                    <div>
                        <Input
                            defaultValue={flow.name}
                            onBlur={(e) => {
                                const newName = e.target.value;
                                updateFlow(flow.id, { name: newName });
                            }}
                            className="text-lg font-bold border-none shadow-none p-0 h-auto focus-visible:ring-0 bg-transparent w-[300px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400"
                        />
                        <div className="text-xs text-green-600 flex items-center gap-1">
                            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                            {t('automation.builder.saved')}
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <div className="flex items-center border-r border-zinc-200 dark:border-zinc-800 mr-2 pr-2 gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={undo}
                            disabled={history.length === 0}
                            title={t('automation.builder.undo')}
                            className="h-8 w-8 text-zinc-600 dark:text-zinc-400"
                        >
                            <Undo2 className="w-4 h-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={redo}
                            disabled={future.length === 0}
                            title={t('automation.builder.redo')}
                            className="h-8 w-8"
                        >
                            <Redo2 className="w-4 h-4" />
                        </Button>
                    </div>
                    <Button variant="outline" size="sm" onClick={autoLayout} className="flex items-center gap-2 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-700">
                        <RefreshCw className="w-4 h-4" />
                        {t('automation.builder.layout')}
                    </Button>
                    <Button variant="secondary" onClick={() => setIsPreviewOpen(true)}>{t('automation.builder.preview')}</Button>
                    <Button
                        className={`min-w-[100px] transition-all duration-300 ${publishStatus === 'success' ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'
                            }`}
                        onClick={handlePublish}
                        disabled={publishStatus !== 'idle'}
                    >
                        {publishStatus === 'loading' && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        {publishStatus === 'success' && <Check className="w-4 h-4 mr-2 animate-in zoom-in" />}
                        {publishStatus === 'idle' && t('automation.builder.publish.idle')}
                        {publishStatus === 'loading' && t('automation.builder.publish.loading')}
                        {publishStatus === 'success' && t('automation.builder.publish.success')}
                    </Button>
                </div>
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* Sidebar Toolbar */}
                <aside className="w-16 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex flex-col items-center py-4 gap-4 z-20 shadow-sm text-zinc-500 dark:text-zinc-400 transition-colors">
                    <div
                        className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-grab active:cursor-grabbing tooltip-trigger"
                        title={t('automation.builder.tooltips.message')}
                        draggable
                        onDragStart={(event) => onDragStart(event, 'message')}
                    >
                        <MessageSquare className="w-5 h-5" />
                    </div>
                    <div
                        className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-pink-50 hover:text-pink-600 transition-colors cursor-grab active:cursor-grabbing"
                        title={t('automation.builder.tooltips.image')}
                        draggable
                        onDragStart={(event) => onDragStart(event, 'image')}
                    >
                        <ImageIcon className="w-5 h-5" />
                    </div>
                    <div
                        className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-purple-50 hover:text-purple-600 transition-colors cursor-grab active:cursor-grabbing"
                        title={t('automation.builder.tooltips.delay')}
                        draggable
                        onDragStart={(event) => onDragStart(event, 'delay')}
                    >
                        <Clock className="w-5 h-5" />
                    </div>
                    <div
                        className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-orange-50 hover:text-orange-600 transition-colors cursor-grab active:cursor-grabbing"
                        title={t('automation.builder.tooltips.condition')}
                        draggable
                        onDragStart={(event) => onDragStart(event, 'condition')}
                    >
                        <GitBranch className="w-5 h-5" />
                    </div>
                    <div
                        className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-yellow-50 hover:text-yellow-600 transition-colors cursor-grab active:cursor-grabbing"
                        title={t('automation.builder.tooltips.action')}
                        draggable
                        onDragStart={(event) => onDragStart(event, 'action')}
                    >
                        <Zap className="w-5 h-5" />
                    </div>
                    <div
                        className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-green-50 hover:text-green-600 transition-colors cursor-grab active:cursor-grabbing"
                        title={t('automation.builder.tooltips.userInput')}
                        draggable
                        onDragStart={(event) => onDragStart(event, 'user_input')}
                    >
                        <Type className="w-5 h-5" />
                    </div>
                </aside>

                {/* Canvas Area */}
                <div className={`flex-1 relative overflow-hidden bg-dots ${isSpacePressed ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'}`}
                    onMouseMove={handleMouseMove} // Redundant but harmless, keeps local context
                    onMouseUp={handleMouseUp}
                    onMouseDown={(e) => handleMouseDown(e)}
                    onWheel={handleWheel}
                    onDragOver={onDragOver}
                    onDrop={onDrop}
                    ref={containerRef}
                >
                    <div
                        className="absolute inset-0 pointer-events-none opacity-10 dark:opacity-20 transition-opacity bg-[radial-gradient(#ddd_1px,transparent_1px)] dark:bg-[radial-gradient(#555_1px,transparent_1px)]"
                        style={{
                            backgroundSize: '20px 20px',
                            transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
                            transformOrigin: '0 0'
                        }}
                    />

                    {/* Transform Container */}
                    <div
                        className="absolute inset-0 w-full h-full transform-origin-tl"
                        style={{
                            transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
                            transformOrigin: '0 0'
                        }}
                    >
                        {/* Edges SVG Layer */}
                        <svg className="absolute overflow-visible w-full h-full pointer-events-none z-0">
                            <defs>
                                <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                                    <polygon points="0 0, 10 3.5, 0 7" className="fill-slate-400 dark:fill-zinc-600" />
                                </marker>
                                <marker id="arrowhead-selected" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                                    <polygon points="0 0, 10 3.5, 0 7" className="fill-blue-600 dark:fill-blue-500" />
                                </marker>
                            </defs>

                            {/* Existing Edges */}
                            {flow.edges?.map(edge => {
                                const start = getNodeAnchor(edge.source, 'source', edge.sourceHandle);
                                const end = getNodeAnchor(edge.target, 'target');
                                const isSelected = edge.id === selectedEdgeId;

                                return (
                                    <g key={edge.id}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedEdgeId(edge.id);
                                            setSelectedNodeId(null);
                                        }}
                                        className="cursor-pointer group pointer-events-auto"
                                    >
                                        {/* Hit Area (Invisible but wide) */}
                                        <path
                                            stroke="transparent"
                                            strokeWidth="20"
                                            fill="none"
                                        />
                                        {/* Visual Line */}
                                        <path
                                            d={getBezierPath(start.x, start.y, end.x, end.y)}
                                            className={isSelected ? "stroke-blue-600 dark:stroke-blue-500" : "stroke-slate-400 dark:stroke-zinc-600"}
                                            strokeWidth={isSelected ? "3" : "2"}
                                            fill="none"
                                            markerEnd={isSelected ? "url(#arrowhead-selected)" : "url(#arrowhead)"}
                                        />
                                    </g>
                                );
                            })}

                            {/* Drawing Edge */}
                            {drawingEdge && (
                                <path
                                    d={getBezierPath(
                                        getNodeAnchor(drawingEdge.startNodeId, 'source', drawingEdge.sourceHandle).x,
                                        getNodeAnchor(drawingEdge.startNodeId, 'source', drawingEdge.sourceHandle).y,
                                        drawingEdge.current.x,
                                        drawingEdge.current.y
                                    )}
                                    stroke="#3b82f6"
                                    strokeWidth="2"
                                    fill="none"
                                    strokeDasharray="5,5"
                                />
                            )}
                        </svg>

                        {/* Nodes */}
                        {flow.nodes.map(node => (
                            <div key={node.id} className="absolute">
                                <FlowNodeComponent
                                    node={node}
                                    selected={selectedNodeId === node.id}
                                    onSelect={setSelectedNodeId}
                                    onEdit={(id: string) => {
                                        setSelectedNodeId(id);
                                        setIsSidebarOpen(true);
                                    }}
                                    onMouseDown={handleMouseDown}
                                    onConnectStart={handleConnectStart}
                                    onConnectEnd={handleConnectEnd}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Property Editor Sidebar */}
            {
                selectedNode && isSidebarOpen && (
                    <div className="absolute top-16 right-0 w-[350px] bottom-0 bg-white dark:bg-zinc-900 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl z-30 flex flex-col animate-in slide-in-from-right duration-200 transition-colors">
                        <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                            <span className="font-bold text-lg text-zinc-800 dark:text-zinc-100">{t('automation.builder.sidebar.title')}</span>
                            <Button variant="ghost" size="sm" onClick={() => setIsSidebarOpen(false)} className="dark:text-zinc-400 dark:hover:text-zinc-100">{t('automation.builder.sidebar.close')}</Button>
                        </div>

                        <div className="p-6 space-y-6 flex-1 overflow-y-auto">
                            {/* Common: Label */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-zinc-500 uppercase">{t('automation.builder.properties.stepName')}</label>
                                <Input
                                    value={selectedNode.data.label || ''}
                                    onChange={(e) => updateSelectedNode({ label: e.target.value }, true)}
                                    onBlur={(e) => {
                                        const oldFlow = (window as any)._preEditFlow;
                                        if (oldFlow && JSON.stringify(oldFlow.nodes.find((n: any) => n.id === selectedNode.id)?.data) !== JSON.stringify(selectedNode.data)) {
                                            pushToHistory(oldFlow);
                                            saveFlow(flow);
                                        }
                                        delete (window as any)._preEditFlow;
                                    }}
                                    onFocus={() => {
                                        (window as any)._preEditFlow = JSON.parse(JSON.stringify(flow));
                                    }}
                                />
                            </div>

                            {/* Trigger Specific */}
                            {selectedNode.type === 'trigger' && (
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-zinc-500 uppercase">{t('automation.builder.properties.keywordsLabel')}</label>
                                    <Input
                                        value={selectedNode.data.keywords?.join(", ") || ''}
                                        onChange={(e) => updateSelectedNode({ keywords: e.target.value.split(",").map(s => s.trim()) }, true)}
                                        onBlur={() => {
                                            const oldFlow = (window as any)._preEditFlow;
                                            if (oldFlow) pushToHistory(oldFlow);
                                            delete (window as any)._preEditFlow;
                                        }}
                                        onFocus={() => {
                                            (window as any)._preEditFlow = JSON.parse(JSON.stringify(flow));
                                        }}
                                        placeholder={t('automation.builder.properties.keywordsPlaceholder')}
                                    />
                                    <p className="text-xs text-zinc-400">{t('automation.builder.properties.keywordsDesc')}</p>
                                </div>
                            )}

                            {/* Message Specific */}
                            {selectedNode.type === 'message' && (
                                <div className="space-y-2">

                                    <label className="text-xs font-semibold text-zinc-500 uppercase">{t('automation.builder.properties.messageLabel')}</label>
                                    <textarea
                                        className="w-full min-h-[150px] p-3 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-100 placeholder:text-zinc-500"
                                        value={selectedNode.data.text || ''}
                                        onChange={(e) => updateSelectedNode({ text: e.target.value }, true)}
                                        onBlur={() => {
                                            const oldFlow = (window as any)._preEditFlow;
                                            if (oldFlow) pushToHistory(oldFlow);
                                            delete (window as any)._preEditFlow;
                                        }}
                                        onFocus={() => {
                                            (window as any)._preEditFlow = JSON.parse(JSON.stringify(flow));
                                        }}
                                        placeholder={t('automation.builder.properties.messagePlaceholder')}
                                    />
                                    {selectedNode.data.buttons && (
                                        <div className="flex flex-col gap-2 mt-2">
                                            {selectedNode.data.buttons.map((btn, idx) => (
                                                <div key={btn.id} className="flex gap-2">
                                                    <Input
                                                        value={btn.label}
                                                        onChange={(e) => {
                                                            const newButtons = [...(selectedNode.data.buttons || [])];
                                                            newButtons[idx].label = e.target.value;
                                                            updateSelectedNode({ buttons: newButtons });
                                                        }}
                                                    />
                                                    <Button variant="ghost" size="icon" onClick={() => {
                                                        const newButtons = selectedNode.data.buttons?.filter(b => b.id !== btn.id);
                                                        updateSelectedNode({ buttons: newButtons });
                                                    }}>
                                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-500"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="w-full mt-2 border-dashed dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                                        onClick={() => {
                                            const newBtn = { id: crypto.randomUUID(), label: t('automation.builder.properties.buttonDefault') };
                                            updateSelectedNode({ buttons: [...(selectedNode.data.buttons || []), newBtn] });
                                        }}
                                    >
                                        {t('automation.builder.properties.addButton')}
                                    </Button>
                                </div>
                            )}

                            {/* Delay Specific */}
                            {selectedNode.type === 'delay' && (
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-zinc-500 uppercase">{t('automation.builder.properties.delayLabel')}</label>
                                    <Input
                                        type="number"
                                        value={selectedNode.data.delaySeconds || 3}
                                        onChange={(e) => updateSelectedNode({ delaySeconds: parseInt(e.target.value) }, true)}
                                        onBlur={() => {
                                            const oldFlow = (window as any)._preEditFlow;
                                            if (oldFlow) pushToHistory(oldFlow);
                                            delete (window as any)._preEditFlow;
                                        }}
                                        onFocus={() => {
                                            (window as any)._preEditFlow = JSON.parse(JSON.stringify(flow));
                                        }}
                                    />
                                </div>
                            )}

                            {/* Image Specific */}
                            {selectedNode.type === 'image' && (
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-zinc-500 uppercase">{t('automation.builder.properties.imageLabel')}</label>
                                    <div className="border-2 border-dashed border-zinc-200 dark:border-zinc-700 rounded-lg p-4 flex flex-col items-center justify-center gap-2 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors relative">
                                        {selectedNode.data.mediaUrl ? (
                                            <div className="relative w-full h-32 rounded-lg overflow-hidden group/image">
                                                <img src={selectedNode.data.mediaUrl} className="w-full h-full object-cover" />
                                                <button
                                                    onClick={() => updateSelectedNode({ mediaUrl: '' })}
                                                    className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white p-1 rounded-full opacity-0 group-hover/image:opacity-100 transition-opacity"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                                                </button>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 text-blue-500 rounded-full flex items-center justify-center">
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /></svg>
                                                </div>
                                                <div className="text-center">
                                                    <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">{t('automation.builder.properties.selectImage')}</p>
                                                    <p className="text-xs text-zinc-400">JPG, PNG (max 5MB)</p>
                                                </div>
                                                <input
                                                    type="file"
                                                    className="absolute inset-0 opacity-0 cursor-pointer"
                                                    accept="image/*"
                                                    onChange={async (e) => {
                                                        const file = e.target.files?.[0];
                                                        if (!file) return;

                                                        const formData = new FormData();
                                                        formData.append('file', file);

                                                        try {
                                                            const res = await fetch('/api/upload', {
                                                                method: 'POST',
                                                                body: formData
                                                            });
                                                            if (res.ok) {
                                                                const data = await res.json();
                                                                updateSelectedNode({ mediaUrl: data.url });
                                                            } else {
                                                                alert(t('automation.builder.properties.uploadError'));
                                                            }
                                                        } catch (err) {
                                                            console.error(err);
                                                            alert(t('automation.builder.properties.networkError'));
                                                        }
                                                    }}
                                                />
                                            </>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Condition Specific */}
                            {selectedNode.type === 'condition' && (
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-zinc-500 uppercase">{t('automation.builder.properties.variableLabel')}</label>
                                        <Input
                                            value={selectedNode.data.condition?.variable || ''}
                                            onChange={(e) => updateSelectedNode({ condition: { ...selectedNode.data.condition, variable: e.target.value } }, true)}
                                            onBlur={() => {
                                                const oldFlow = (window as any)._preEditFlow;
                                                if (oldFlow) pushToHistory(oldFlow);
                                                delete (window as any)._preEditFlow;
                                            }}
                                            onFocus={() => {
                                                (window as any)._preEditFlow = JSON.parse(JSON.stringify(flow));
                                            }}
                                            placeholder="Ж.нь: Tag, Gender"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-zinc-500 uppercase">{t('automation.builder.properties.conditionLabel')}</label>
                                        <select
                                            className="w-full p-2 rounded-lg border border-zinc-200 text-sm bg-white dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-100"
                                            value={selectedNode.data.condition?.operator || 'equals'}
                                            onChange={(e) => updateSelectedNode({ condition: { ...selectedNode.data.condition, operator: e.target.value as any } })}
                                        >
                                            <option value="equals">{t('automation.builder.properties.operator.equals')}</option>
                                            <option value="contains">{t('automation.builder.properties.operator.contains')}</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-zinc-500 uppercase">{t('automation.builder.properties.valueLabel')}</label>
                                        <Input
                                            value={selectedNode.data.condition?.value || ''}
                                            onChange={(e) => updateSelectedNode({ condition: { ...selectedNode.data.condition, value: e.target.value } }, true)}
                                            onBlur={() => {
                                                const oldFlow = (window as any)._preEditFlow;
                                                if (oldFlow) pushToHistory(oldFlow);
                                                delete (window as any)._preEditFlow;
                                            }}
                                            onFocus={() => {
                                                (window as any)._preEditFlow = JSON.parse(JSON.stringify(flow));
                                            }}
                                            placeholder="Ж.нь: Yes, VIP"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Action Specific */}
                            {selectedNode.type === 'action' && (
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-zinc-500 uppercase">{t('automation.builder.properties.actionLabel')}</label>
                                        <select
                                            className="w-full p-2 border border-zinc-200 rounded-md text-sm dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-100"
                                            value={selectedNode.data.action?.type || 'add_tag'}
                                            onChange={(e) => updateSelectedNode({ action: { ...selectedNode.data.action, type: e.target.value as any } })}
                                        >
                                            <option value="add_tag">{t('automation.builder.properties.actionTypes.addTag')}</option>
                                            <option value="remove_tag">{t('automation.builder.properties.actionTypes.removeTag')}</option>
                                            <option value="set_field">{t('automation.builder.properties.actionTypes.setField')}</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        {selectedNode.data.action?.type === 'set_field' && (
                                            <>
                                                <label className="text-xs font-semibold text-zinc-500 uppercase">{t('automation.builder.properties.fieldName')}</label>
                                                <Input
                                                    value={selectedNode.data.action?.fieldName || ''}
                                                    onChange={(e) => updateSelectedNode({ action: { ...selectedNode.data.action, fieldName: e.target.value } }, true)}
                                                    onBlur={() => {
                                                        const oldFlow = (window as any)._preEditFlow;
                                                        if (oldFlow) pushToHistory(oldFlow);
                                                        delete (window as any)._preEditFlow;
                                                    }}
                                                    onFocus={() => {
                                                        (window as any)._preEditFlow = JSON.parse(JSON.stringify(flow));
                                                    }}
                                                    placeholder="Ж.нь: Phone"
                                                />
                                            </>
                                        )}
                                        <label className="text-xs font-semibold text-zinc-500 uppercase">{t('automation.builder.properties.valueTag')}</label>
                                        <Input
                                            value={selectedNode.data.action?.value || ''}
                                            onChange={(e) => updateSelectedNode({ action: { ...selectedNode.data.action, value: e.target.value } }, true)}
                                            onBlur={() => {
                                                const oldFlow = (window as any)._preEditFlow;
                                                if (oldFlow) pushToHistory(oldFlow);
                                                delete (window as any)._preEditFlow;
                                            }}
                                            onFocus={() => {
                                                (window as any)._preEditFlow = JSON.parse(JSON.stringify(flow));
                                            }}
                                            placeholder="Ж.нь: VIP, Interested"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* User Input Specific */}
                            {selectedNode.type === 'user_input' && (
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-zinc-500 uppercase">{t('automation.builder.properties.questionLabel')}</label>
                                        <textarea
                                            className="w-full min-h-[100px] p-2 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-100 placeholder:text-zinc-500"
                                            value={selectedNode.data.text || ''}
                                            onChange={(e) => updateSelectedNode({ text: e.target.value }, true)}
                                            onBlur={() => {
                                                const oldFlow = (window as any)._preEditFlow;
                                                if (oldFlow) pushToHistory(oldFlow);
                                                delete (window as any)._preEditFlow;
                                            }}
                                            onFocus={() => {
                                                (window as any)._preEditFlow = JSON.parse(JSON.stringify(flow));
                                            }}
                                            placeholder={t('automation.builder.properties.questionPlaceholder')}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-zinc-500 uppercase">{t('automation.builder.properties.saveToLabel')}</label>
                                        <Input
                                            value={selectedNode.data.userInput?.variable || ''}
                                            onChange={(e) => updateSelectedNode({ userInput: { ...selectedNode.data.userInput, variable: e.target.value } }, true)}
                                            onBlur={() => {
                                                const oldFlow = (window as any)._preEditFlow;
                                                if (oldFlow) pushToHistory(oldFlow);
                                                delete (window as any)._preEditFlow;
                                            }}
                                            onFocus={() => {
                                                (window as any)._preEditFlow = JSON.parse(JSON.stringify(flow));
                                            }}
                                            placeholder="Ж.нь: phone_number, email_address"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-zinc-500 uppercase">{t('automation.builder.properties.inputTypeLabel')}</label>
                                        <select
                                            className="w-full p-2 border border-zinc-200 rounded-md text-sm dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-100"
                                            value={selectedNode.data.userInput?.type || 'text'}
                                            onChange={(e) => updateSelectedNode({ userInput: { ...selectedNode.data.userInput, type: e.target.value as any } })}
                                        >
                                            <option value="text">{t('automation.builder.properties.inputTypes.text')}</option>
                                            <option value="email">{t('automation.builder.properties.inputTypes.email')}</option>
                                            <option value="phone">{t('automation.builder.properties.inputTypes.phone')}</option>
                                            <option value="number">{t('automation.builder.properties.inputTypes.number')}</option>
                                        </select>
                                    </div>
                                </div>
                            )}

                            {/* Delete Node */}
                            <div className="pt-10">
                                {selectedNode.type !== 'trigger' && (
                                    <Button
                                        variant="destructive"
                                        className="w-full"
                                        onClick={() => {
                                            pushToHistory(flow);
                                            const updatedNodes = flow.nodes.filter(n => n.id !== selectedNode.id);
                                            const updatedEdges = flow.edges.filter(e => e.source !== selectedNode.id && e.target !== selectedNode.id);
                                            const updatedFlow = { ...flow, nodes: updatedNodes, edges: updatedEdges };
                                            setFlow(updatedFlow);
                                            saveFlow(updatedFlow);
                                            setSelectedNodeId(null);
                                        }}
                                    >
                                        {t('automation.builder.properties.deleteStep')}
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Preview Simulator Overlay */}
            {
                isPreviewOpen && (
                    <div className="fixed inset-0 z-[100] flex justify-end">
                        <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={() => setIsPreviewOpen(false)} />
                        <PreviewSimulator
                            flow={flow}
                            onClose={() => setIsPreviewOpen(false)}
                        />
                    </div>
                )
            }
        </div >
    );
}
