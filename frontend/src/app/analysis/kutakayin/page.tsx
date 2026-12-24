'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Box, Typography, IconButton, Tooltip, CircularProgress, Tab, Table, TableHead, TableBody, TableRow, TableCell, TextField, Popover, Autocomplete, Button, Dialog, DialogTitle, DialogContent, DialogActions, Checkbox, List, ListItem, ListItemButton, ListItemText, Divider, Chip } from '@mui/material';
import { TabContext, TabList } from '@mui/lab';
import DriveFileMoveOutlinedIcon from '@mui/icons-material/DriveFileMoveOutlined';
import NorthEastIcon from '@mui/icons-material/NorthEast';
import SouthWestIcon from '@mui/icons-material/SouthWest';
import CheckIcon from '@mui/icons-material/Check';
import FunctionsIcon from '@mui/icons-material/Functions';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import RequestQuoteOutlinedIcon from '@mui/icons-material/RequestQuoteOutlined';
import TableChartOutlinedIcon from '@mui/icons-material/TableChartOutlined';
import EngineeringIcon from '@mui/icons-material/Engineering';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import AddCardOutlinedIcon from '@mui/icons-material/AddCardOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import HandshakeOutlinedIcon from '@mui/icons-material/HandshakeOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { useTranslation } from 'react-i18next';
import PageContents from '@/components/PageContents';
import { PageButton } from '@/tsui/Buttons/PageButton';
import { mainPrimaryColor } from '@/theme';
import * as Api from '@/api';
import { formatCurrencyRounded } from '@/lib/format_currency';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import { Paper } from '@mui/material';
import KutakayinCreateDialog from './KutakayinCreateDialog';
import ChooseEstimationDialog from '@/app/analysis/structural/ChooseEstimationDialog';

interface KutakayinRow {
    laborItemId: string;
    estimateRowId?: string;
    laborOfferItemName: string;
    unitSymbol: string;
    quantity: number;
    estimatedUnitCost: number;
    estimatedMaterialUnitCost: number;
    actualUnitCost: number | null;
    actualMaterialUnitCost: number | null;
    unitCostSource: string | null;
    sectionName: string;
    subsectionName: string;
}

interface LaborRow { _id: string; laborItemId: string; isGroupRow: boolean; fullCode: string; catalogName: string; laborOfferItemName: string; unitSymbol: string; quantity: number; changableAveragePrice: number; cost: number; }
interface GroupedLabor { laborItemId: string; fullCode: string; name: string; unitSymbol: string; totalCost: number; totalQuantity: number; items: LaborRow[]; }
interface MaterialRow { _id: string; materialItemId: string; materialCatalogName: string; materialCatalogFullCode: string; materialOfferItemName: string; unitSymbol: string; quantity: number; changableAveragePrice: number; cost: number; }
interface GroupedMaterial { materialItemId: string; materialFullCode: string; materialName: string; unitSymbol: string; totalCost: number; totalQuantity: number; items: MaterialRow[]; }

interface SubcontractItem {
    rowKey: string;
    rowName: string;
    volume?: number;
    companyId?: string;
    companyName?: string;
    unitPrice?: number;
}

interface KutakayinRecord {
    _id: string;
    name: string;
    estimateId?: string;
    estimateName?: string;
    rows?: KutakayinRow[];
    subcontracts?: SubcontractItem[];
    createdAt: string;
}

const GSEP = '1px solid #e8f4f6';
const ROW_LINE = '1px solid #f0f2f4';
const thBase: React.CSSProperties = { padding: '8px 10px', whiteSpace: 'nowrap', position: 'relative', fontWeight: 600, fontSize: '0.75rem', color: '#6b7280', backgroundColor: '#fff', letterSpacing: '0.03em', textTransform: 'uppercase', border: 'none', borderBottom: '2px solid #e8f7f9' };
const thStyle = (extra: React.CSSProperties = {}): React.CSSProperties => ({ ...thBase, ...extra });
const tdBase: React.CSSProperties = { padding: '7px 10px', fontSize: '0.82rem', verticalAlign: 'middle', border: 'none', borderBottom: ROW_LINE };
const tdStyle = (extra: React.CSSProperties = {}): React.CSSProperties => ({ ...tdBase, ...extra });
const NCOLS = 9;

export default function KutakayinPage() {
    const { t } = useTranslation();
    const router = useRouter();
    const searchParams = useSearchParams();
    const selectedId = searchParams.get('id');

    const [records, setRecords] = useState<KutakayinRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [createOpen, setCreateOpen] = useState(false);
    const [pickEstimateOpen, setPickEstimateOpen] = useState(false);
    const [detail, setDetail] = useState<KutakayinRecord | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [laborGroups, setLaborGroups] = useState<GroupedLabor[]>([]);
    const [laborGroupsLoading, setLaborGroupsLoading] = useState(false);
    const [matGroups, setMatGroups] = useState<GroupedMaterial[]>([]);
    const [matGroupsLoading, setMatGroupsLoading] = useState(false);
    const [laborExpanded, setLaborExpanded] = useState<Record<string, boolean>>({});
    const [matExpanded, setMatExpanded] = useState<Record<string, boolean>>({});
    const [renamingId, setRenamingId] = useState<string | null>(null);
    const [renameValue, setRenameValue] = useState('');
    const [moveAnchor, setMoveAnchor] = useState<HTMLElement | null>(null);
    const [movingRow, setMovingRow] = useState<KutakayinRow | null>(null);
    const [moveSection, setMoveSection] = useState('');
    const [moveSubsection, setMoveSubsection] = useState('');
    const [subcontractOpen, setSubcontractOpen] = useState(false);
    const [subcontractState, setSubcontractState] = useState<{ rowKey: string; rowName: string; rowQuantity: number; unitSymbol: string; laborItemId: string; checked: boolean; volume: number; companyId: string; companyName: string; }[]>([]);
    const [savingSubcontracts, setSavingSubcontracts] = useState(false);
    const [subcontractCompanies, setSubcontractCompanies] = useState<{ _id: string; companyName: string; }[]>([]);
    const [cheapestOffers, setCheapestOffers] = useState<{ laborItemId: string; price: number; companyId: string; companyName: string; }[]>([]);
    const [leftWidth, setLeftWidth] = useState(280);
    const [costTreeAnchor, setCostTreeAnchor] = useState<HTMLElement | null>(null);
    const [costTreeRow, setCostTreeRow] = useState<KutakayinRow | null>(null);

    useEffect(() => {
        Api.requestSession<KutakayinRecord[]>({ command: 'kutakayin/fetch_all' })
            .then(data => setRecords(data ?? []))
            .catch(() => {})
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        if (!selectedId) { setDetail(null); setLaborGroups([]); setMatGroups([]); return; }
        setDetailLoading(true);
        Api.requestSession<KutakayinRecord>({ command: 'kutakayin/fetch', args: { id: selectedId } })
            .then(data => { setDetail(data ?? null); })
            .catch(() => {})
            .finally(() => setDetailLoading(false));
    }, [selectedId]);

    const tabParam = searchParams.get('tab');
    const activeTab = tabParam && ['general', 'table', 'works', 'materials'].includes(tabParam) ? tabParam : 'general';

    useEffect(() => {
        const estimateId = detail?.estimateId;
        if (!estimateId || !selectedId) return;
        if (activeTab === 'works' && laborGroups.length === 0) {
            setLaborGroupsLoading(true);
            Api.requestSession<LaborRow[]>({ command: 'estimate/fetch_labor_for_analysis', args: { estimateId } })
                .then(rows_ => {
                    const map = new Map<string, GroupedLabor>();
                    for (const row of (rows_ ?? [])) {
                        const key = String(row.laborItemId);
                        const name = row.isGroupRow ? (row.laborOfferItemName || row.catalogName) : row.catalogName;
                        if (!map.has(key)) map.set(key, { laborItemId: key, fullCode: row.fullCode, name, unitSymbol: row.unitSymbol ?? '', totalCost: 0, totalQuantity: 0, items: [] });
                        const g = map.get(key)!;
                        g.totalCost += row.cost;
                        g.totalQuantity += Number(row.quantity ?? 0);
                        g.items.push(row);
                    }
                    setLaborGroups(Array.from(map.values()));
                })
                .finally(() => setLaborGroupsLoading(false));
        }
        if (activeTab === 'materials' && matGroups.length === 0) {
            setMatGroupsLoading(true);
            Api.requestSession<MaterialRow[]>({ command: 'estimate/fetch_materials_for_analysis', args: { estimateId } })
                .then(rows_ => {
                    const map = new Map<string, GroupedMaterial>();
                    for (const row of (rows_ ?? [])) {
                        const key = String(row.materialItemId);
                        if (!map.has(key)) map.set(key, { materialItemId: key, materialFullCode: row.materialCatalogFullCode, materialName: row.materialCatalogName || row.materialOfferItemName, unitSymbol: row.unitSymbol ?? '', totalCost: 0, totalQuantity: 0, items: [] });
                        const g = map.get(key)!;
                        g.totalCost += row.cost;
                        g.totalQuantity += Number(row.quantity ?? 0);
                        g.items.push(row);
                    }
                    setMatGroups(Array.from(map.values()));
                })
                .finally(() => setMatGroupsLoading(false));
        }
    }, [activeTab, detail?.estimateId]);

    const handleCreate = (record: { _id: string; name: string }) => {
        setRecords(prev => [{ ...record, createdAt: new Date().toISOString() }, ...prev]);
        setCreateOpen(false);
        router.push(`?id=${record._id}`);
    };

    const handleDelete = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        await Api.requestSession({ command: 'kutakayin/delete', args: { id } });
        setRecords(prev => prev.filter(r => r._id !== id));
        if (selectedId === id) router.push('/analysis/kutakayin');
    };

    const startRename = (rec: KutakayinRecord, e: React.MouseEvent) => {
        e.stopPropagation();
        setRenamingId(rec._id);
        setRenameValue(rec.name);
    };

    const commitRename = async (id: string) => {
        const name = renameValue.trim();
        if (name) {
            await Api.requestSession({ command: 'kutakayin/rename', args: { id, name } });
            setRecords(prev => prev.map(r => r._id === id ? { ...r, name } : r));
        }
        setRenamingId(null);
    };

    const openMovePopover = (row: KutakayinRow, el: HTMLElement) => {
        setMovingRow(row);
        setMoveSection(row.sectionName ?? '');
        setMoveSubsection(row.subsectionName ?? '');
        setMoveAnchor(el);
    };

    const commitMove = async () => {
        if (!movingRow || !selectedId) return;
        await Api.requestSession({
            command: 'kutakayin/move_row',
            args: { id: selectedId, estimateRowId: movingRow.estimateRowId ?? movingRow.laborItemId },
            values: { sectionName: moveSection.trim(), subsectionName: moveSubsection.trim() },
        });
        setDetail(prev => prev ? {
            ...prev,
            rows: prev.rows?.map(r =>
                (r.estimateRowId ?? r.laborItemId) === (movingRow.estimateRowId ?? movingRow.laborItemId)
                    ? { ...r, sectionName: moveSection.trim(), subsectionName: moveSubsection.trim() }
                    : r
            ),
        } : prev);
        setMoveAnchor(null);
        setMovingRow(null);
    };

    const openSubcontractModal = () => {
        if (!detail) return;
        const existing = detail.subcontracts ?? [];
        const st = (detail.rows ?? []).map(r => {
            const key = r.estimateRowId ?? r.laborItemId;
            const ex = existing.find(e => e.rowKey === key);
            return {
                rowKey: key,
                rowName: r.laborOfferItemName,
                rowQuantity: r.quantity,
                unitSymbol: r.unitSymbol ?? '',
                laborItemId: r.laborItemId,
                checked: !!ex,
                volume: ex?.volume ?? r.quantity,
                companyId: ex?.companyId ?? '',
                companyName: ex?.companyName ?? '',
            };
        });
        setSubcontractState(st);
        if (subcontractCompanies.length === 0) {
            Api.requestSession<{ _id: string; companyName: string; }[]>({ command: 'accounts/has_labor_offer' })
                .then(d => setSubcontractCompanies(d ?? []))
                .catch(() => {});
        }
        setCheapestOffers([]);
        Api.requestSession<{ laborItemId: string; price: number; companyId: string; companyName: string; }[]>({
            command: 'kutakayin/cheapest_offers',
            args: { id: detail._id },
        })
            .then(d => setCheapestOffers(d ?? []))
            .catch(() => {});
        setSubcontractOpen(true);
    };

    const saveSubcontracts = async () => {
        if (!detail) return;
        setSavingSubcontracts(true);
        const subcontracts: SubcontractItem[] = subcontractState
            .filter(s => s.checked)
            .map(s => ({
                rowKey: s.rowKey,
                rowName: s.rowName,
                volume: s.volume,
                ...(s.companyId ? { companyId: s.companyId, companyName: s.companyName } : s.companyName ? { companyName: s.companyName } : {}),
            }));
        try {
            await Api.requestSession({ command: 'kutakayin/update_subcontracts', args: { id: detail._id }, values: { subcontracts } });
            setDetail(prev => prev ? { ...prev, subcontracts } : prev);
            setSubcontractOpen(false);
        } catch (e) {}
        setSavingSubcontracts(false);
    };

    const handleTabChange = (_: any, v: string) => {
        const p = new URLSearchParams(searchParams.toString());
        p.set('tab', v);
        router.replace(`?${p.toString()}`, { scroll: false });
    };

    // Detail view
    if (selectedId) {
        const record = records.find(r => r._id === selectedId) ?? detail ?? null;
        const linkedEstimateName = record?.estimateName ?? detail?.estimateName;
        const rows = detail?.rows ?? [];

        return (
            <PageContents title='Kutakayin Analytics'>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 1 }}>
                    <IconButton onClick={() => router.push('/analysis/kutakayin')} size='small' sx={{ color: 'text.secondary', '&:hover': { color: mainPrimaryColor } }}>
                        <ArrowBackIcon fontSize='small' />
                    </IconButton>
                    <Typography variant='h6' sx={{ fontWeight: 600 }}>{record?.name}</Typography>
                </Box>
                <TabContext value={activeTab}>
                    <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                        <TabList onChange={handleTabChange} sx={{ '& .MuiTabs-indicator': { backgroundColor: mainPrimaryColor }, '& .MuiTab-root.Mui-selected': { color: mainPrimaryColor } }}>
                            <Tab label={<Box component='span' sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}><ReceiptLongOutlinedIcon sx={{ fontSize: 18 }} />Ընդհանուր</Box>} value='general' />
                            <Tab label={<Box component='span' sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}><TableChartOutlinedIcon sx={{ fontSize: 18 }} />{t('Analysis')}</Box>} value='table' />
                            <Tab label={<Box component='span' sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}><EngineeringIcon sx={{ fontSize: 18 }} />Աշխատանքներ</Box>} value='works' />
                            <Tab label={<Box component='span' sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}><CategoryOutlinedIcon sx={{ fontSize: 18 }} />Նյութեր</Box>} value='materials' />
                        </TabList>
                    </Box>

                    {/* General tab */}
                    {activeTab === 'general' && (
                        <Box sx={{ pt: 3 }}>
                            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                <Box onClick={() => setPickEstimateOpen(true)} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.5, width: 118, height: 96, px: 1, py: 1, bgcolor: '#fff', borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.08)', cursor: 'pointer', transition: 'box-shadow 0.2s, transform 0.15s, background-color 0.15s', '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.13)', transform: 'translateY(-2px)', bgcolor: 'rgba(0,163,180,0.06)' }, '&:hover svg': { opacity: '1 !important' } }}>
                                    <RequestQuoteOutlinedIcon sx={{ fontSize: 24, color: mainPrimaryColor, opacity: 0.55 }} />
                                    <Typography sx={{ fontSize: '0.68rem', fontWeight: 600, color: '#1a1a1a', textAlign: 'center', lineHeight: 1.25 }}>Կցել նախահաշիվ</Typography>
                                </Box>
                                <Box onClick={() => {}} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.5, width: 118, height: 96, px: 1, py: 1, bgcolor: '#fff', borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.08)', cursor: 'pointer', transition: 'box-shadow 0.2s, transform 0.15s, background-color 0.15s', '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.13)', transform: 'translateY(-2px)', bgcolor: 'rgba(0,163,180,0.06)' }, '&:hover svg': { opacity: '1 !important' } }}>
                                    <EngineeringIcon sx={{ fontSize: 24, color: '#1565c0', opacity: 0.55 }} />
                                    <Typography sx={{ fontSize: '0.68rem', fontWeight: 600, color: '#1a1a1a', textAlign: 'center', lineHeight: 1.25 }}>Ավելացնել աշխատանք</Typography>
                                </Box>
                                <Box onClick={() => {}} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.5, width: 118, height: 96, px: 1, py: 1, bgcolor: '#fff', borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.08)', cursor: 'pointer', transition: 'box-shadow 0.2s, transform 0.15s, background-color 0.15s', '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.13)', transform: 'translateY(-2px)', bgcolor: 'rgba(0,163,180,0.06)' }, '&:hover svg': { opacity: '1 !important' } }}>
                                    <AutoAwesomeOutlinedIcon sx={{ fontSize: 24, color: '#7b1fa2', opacity: 0.55 }} />
                                    <Typography sx={{ fontSize: '0.68rem', fontWeight: 600, color: '#1a1a1a', textAlign: 'center', lineHeight: 1.25 }}>Գեներացնել նախահաշիվ</Typography>
                                </Box>
                                <Box onClick={() => {}} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.5, width: 118, height: 96, px: 1, py: 1, bgcolor: '#fff', borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.08)', cursor: 'pointer', transition: 'box-shadow 0.2s, transform 0.15s, background-color 0.15s', '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.13)', transform: 'translateY(-2px)', bgcolor: 'rgba(229,57,53,0.06)' }, '&:hover svg': { opacity: '1 !important' } }}>
                                    <AddCardOutlinedIcon sx={{ fontSize: 24, color: '#e53935', opacity: 0.55 }} />
                                    <Typography sx={{ fontSize: '0.68rem', fontWeight: 600, color: '#1a1a1a', textAlign: 'center', lineHeight: 1.25 }}>Այլ ծախսեր</Typography>
                                </Box>
                                <Box onClick={() => {}} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.5, width: 118, height: 96, px: 1, py: 1, bgcolor: '#fff', borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.08)', cursor: 'pointer', transition: 'box-shadow 0.2s, transform 0.15s, background-color 0.15s', '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.13)', transform: 'translateY(-2px)', bgcolor: 'rgba(84,110,122,0.06)' }, '&:hover svg': { opacity: '1 !important' } }}>
                                    <TuneOutlinedIcon sx={{ fontSize: 24, color: '#546e7a', opacity: 0.55 }} />
                                    <Typography sx={{ fontSize: '0.68rem', fontWeight: 600, color: '#1a1a1a', textAlign: 'center', lineHeight: 1.25 }}>Վերադիր ծախսեր</Typography>
                                </Box>
                                <Box onClick={() => {}} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.5, width: 118, height: 96, px: 1, py: 1, bgcolor: '#fff', borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.08)', cursor: 'pointer', transition: 'box-shadow 0.2s, transform 0.15s, background-color 0.15s', '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.13)', transform: 'translateY(-2px)', bgcolor: 'rgba(2,136,209,0.06)' }, '&:hover svg': { opacity: '1 !important' } }}>
                                    <FileDownloadOutlinedIcon sx={{ fontSize: 24, color: '#0288d1', opacity: 0.55 }} />
                                    <Typography sx={{ fontSize: '0.68rem', fontWeight: 600, color: '#1a1a1a', textAlign: 'center', lineHeight: 1.25 }}>Բեռնել տվյալներ</Typography>
                                </Box>
                                <Box onClick={openSubcontractModal} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.5, width: 118, height: 96, px: 1, py: 1, bgcolor: '#fff', borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.08)', cursor: 'pointer', transition: 'box-shadow 0.2s, transform 0.15s, background-color 0.15s', '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.13)', transform: 'translateY(-2px)', bgcolor: 'rgba(0,105,92,0.06)' }, '&:hover svg': { opacity: '1 !important' } }}>
                                    <HandshakeOutlinedIcon sx={{ fontSize: 24, color: '#00695c', opacity: 0.55 }} />
                                    <Typography sx={{ fontSize: '0.68rem', fontWeight: 600, color: '#1a1a1a', textAlign: 'center', lineHeight: 1.25 }}>Ենթակապալ</Typography>
                                </Box>
                            </Box>

                            {/* Charts row — only when rows are loaded */}
                            {rows.length > 0 && (() => {
                                const fmtAMD = (n: number) => formatCurrencyRounded(Math.round(n)) + ' AMD';

                                // Source metadata
                                const srcKeys = ['library', 'market', 'manual', 'none'] as const;
                                type SrcKey = typeof srcKeys[number];
                                const srcLabels: Record<SrcKey, string> = { library: t('Library'), market: t('Market'), manual: t('Manual'), none: t('No data') };
                                const srcGradients: Record<SrcKey, [string, string]> = {
                                    library: ['#A8DED9', '#5CB8B0'],
                                    market:  ['#4EE89A', '#1CA461'],
                                    manual:  ['#FFB300', '#E65100'],
                                    none:    ['#d1d5db', '#9ca3af'],
                                };
                                const srcDots: Record<SrcKey, string> = { library: '#5CB8B0', market: '#1CA461', manual: '#F57C00', none: '#9ca3af' };

                                // --- Chart 1: Հաշվարկային donut ---
                                let donutLabor = 0, donutMat = 0;
                                for (const r of rows) {
                                    const lc = (r.actualUnitCost !== null && r.actualUnitCost > 0) ? r.actualUnitCost : r.estimatedUnitCost;
                                    donutLabor += lc * r.quantity;
                                    const mc = r.actualMaterialUnitCost !== null ? r.actualMaterialUnitCost : (r.estimatedMaterialUnitCost ?? 0);
                                    donutMat += mc * r.quantity;
                                }
                                const donutTotal = donutLabor + donutMat;
                                const donutData = [
                                    { key: 'labor',     name: t('Labor'),     value: donutLabor, pct: donutTotal > 0 ? ((donutLabor / donutTotal) * 100).toFixed(1) : '0.0', inner: '#FF7043', outer: '#BF360C', dot: '#E64A19' },
                                    { key: 'materials', name: t('Materials'), value: donutMat,   pct: donutTotal > 0 ? ((donutMat   / donutTotal) * 100).toFixed(1) : '0.0', inner: '#FFB300', outer: '#E65100', dot: '#F57C00' },
                                ].filter(d => d.value > 0);
                                const hasDonut = donutData.length > 0;

                                // --- Chart 2: Works by data source ---
                                const countBySrc: Record<SrcKey, number> = { library: 0, market: 0, manual: 0, none: 0 };
                                for (const r of rows) {
                                    const src: SrcKey = (r.unitCostSource === 'library' || r.unitCostSource === 'market' || r.unitCostSource === 'manual') ? r.unitCostSource : 'none';
                                    countBySrc[src]++;
                                }
                                const totalItems = rows.length;

                                // --- Chart 3: Materials by data source ---
                                const matCountBySrc: Record<SrcKey, number> = { library: 0, market: 0, manual: 0, none: 0 };
                                let totalMatItems = 0;
                                for (const r of rows) {
                                    const hasMat = (r.estimatedMaterialUnitCost > 0) || (r.actualMaterialUnitCost !== null && r.actualMaterialUnitCost > 0);
                                    if (hasMat) {
                                        const src: SrcKey = (r.unitCostSource === 'library' || r.unitCostSource === 'market' || r.unitCostSource === 'manual') ? r.unitCostSource : 'none';
                                        matCountBySrc[src]++;
                                        totalMatItems++;
                                    }
                                }

                                // --- Chart 4: Cost per 1 m² ---
                                const area = (detail as any)?.estimateConstructionSurface ?? null;
                                let estTotal = 0, actTotal = 0, actRowCount = 0;
                                for (const r of rows) {
                                    const estUnit = r.estimatedUnitCost + (r.estimatedMaterialUnitCost ?? 0);
                                    estTotal += estUnit * r.quantity;
                                    const actUnit = (r.unitCostSource === 'library' || r.unitCostSource === 'market')
                                        ? (r.actualUnitCost ?? 0) + (r.actualMaterialUnitCost ?? r.estimatedMaterialUnitCost ?? 0)
                                        : r.actualUnitCost;
                                    if (actUnit !== null && actUnit > 0) { actTotal += actUnit * r.quantity; actRowCount++; }
                                }
                                const estM2 = area && area > 0 ? estTotal / area : null;
                                const actM2 = area && area > 0 && actRowCount > 0 ? actTotal / area : null;
                                const m2DiffPct = estM2 && actM2 ? ((actM2 - estM2) / estM2) * 100 : null;
                                const maxM2 = Math.max(estM2 ?? estTotal, actM2 !== null ? actM2 : (actTotal > 0 ? actTotal : 0), 1);

                                const renderSrcBars = (counts: Record<SrcKey, number>, total: number) => (
                                    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-around', gap: 1 }}>
                                        {srcKeys.map(k => {
                                            const [c1, c2] = srcGradients[k];
                                            const pct = total > 0 ? (counts[k] / total) * 100 : 0;
                                            return (
                                                <Box key={k}>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                                                        <Typography sx={{ fontSize: '0.72rem', fontWeight: 600, color: '#6b7280' }}>{srcLabels[k]}</Typography>
                                                        <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, background: `linear-gradient(90deg, ${c1}, ${c2})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{counts[k]}</Typography>
                                                    </Box>
                                                    <Box sx={{ height: 10, bgcolor: '#f3f4f6', borderRadius: 4, overflow: 'hidden' }}>
                                                        <Box sx={{ height: '100%', borderRadius: 4, background: `linear-gradient(90deg, ${c1}99, ${c2})`, width: `${pct}%`, transition: 'width 0.4s ease' }} />
                                                    </Box>
                                                </Box>
                                        );
                                        })}
                                        <Typography sx={{ fontSize: '0.65rem', color: '#bbb', textAlign: 'right', mt: 0.5 }}>{total} {t('total')}</Typography>
                                    </Box>
                                );

                                return (
                                    <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2, mt: 3, mb: 1 }}>
                                        {/* Row 1: Հաշվարկային donut */}
                                        <Paper elevation={0} sx={{ flex: 1, border: '1px solid #d0f0f4', borderRadius: 3, background: '#fff', minHeight: 230, display: 'flex', flexDirection: 'column', p: 2 }}>
                                            <Typography variant='caption' sx={{ fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.68rem', textAlign: 'center', mb: 0.5, display: 'block' }}>
                                                {'\u0540\u0561\u0577\u057e\u0561\u0580\u056f\u0561\u0575\u056b\u0576'}
                                            </Typography>
                                            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                                                <ResponsiveContainer width={140} height={120}>
                                                    <PieChart>
                                                        <defs>
                                                            {donutData.map(d => (
                                                                <radialGradient key={d.key} id={`kut-act-${d.key}`} cx='50%' cy='50%' r='50%'>
                                                                    <stop offset='0%' stopColor={d.inner} />
                                                                    <stop offset='100%' stopColor={d.outer} />
                                                                </radialGradient>
                                                            ))}
                                                        </defs>
                                                        <Pie
                                                            data={hasDonut ? donutData : [{ key: 'empty', name: '', value: 1, pct: '0', inner: '#f0f0f0', outer: '#f0f0f0', dot: '#f0f0f0' }]}
                                                            cx='50%' cy='50%' innerRadius={32} outerRadius={54}
                                                            paddingAngle={hasDonut ? 2 : 0} dataKey='value' strokeWidth={0} minAngle={hasDonut ? 6 : 0}
                                                        >
                                                            {hasDonut ? donutData.map(d => (
                                                                <Cell key={d.key} fill={`url(#kut-act-${d.key})`} stroke={d.outer} strokeWidth={0.5} />
                                                            )) : [<Cell key='empty' fill='#f0f0f0' stroke='none' />]}
                                                        </Pie>
                                                        {hasDonut && <RechartsTooltip content={({ active, payload }: any) => {
                                                            if (!active || !payload?.length) return null;
                                                            const e = payload[0];
                                                            return (
                                                                <Paper elevation={3} sx={{ p: 1.5, borderRadius: 2, minWidth: 130 }}>
                                                                    <Typography variant='caption' sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>{e.name}</Typography>
                                                                    <Typography variant='body2' sx={{ color: '#E64A19' }}>{Math.round(e.value).toLocaleString()} AMD</Typography>
                                                                    <Typography variant='caption' sx={{ color: 'text.secondary' }}>{e.payload.pct}%</Typography>
                                                                </Paper>
                                                            );
                                                        }} />}
                                                    </PieChart>
                                                </ResponsiveContainer>
                                            </Box>
                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 1 }}>
                                                {donutData.map(d => (
                                                    <Box key={d.key}>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.4 }}>
                                                            <Box sx={{ width: 10, height: 10, borderRadius: '50%', background: d.dot, flexShrink: 0 }} />
                                                            <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#374151' }}>{d.name}</Typography>
                                                            <Typography sx={{ ml: 'auto', fontSize: '0.72rem', fontWeight: 700, color: d.dot }}>{d.pct}%</Typography>
                                                        </Box>
                                                        <Box sx={{ height: 8, bgcolor: '#f3f4f6', borderRadius: 4, overflow: 'hidden' }}>
                                                            <Box sx={{ height: '100%', borderRadius: 4, background: `linear-gradient(90deg, ${d.inner}99, ${d.outer})`, width: `${d.pct}%`, transition: 'width 0.4s ease' }} />
                                                        </Box>
                                                        <Typography sx={{ fontSize: '0.65rem', color: '#9ca3af', textAlign: 'right', mt: 0.3 }}>{Math.round(d.value).toLocaleString()} AMD</Typography>
                                                    </Box>
                                                ))}
                                            </Box>
                                        </Paper>

                                            {/* Chart 2: Works by data source */}
                                            <Paper elevation={0} sx={{ flex: 1, border: '1px solid #d0f0f4', borderRadius: 3, background: '#fff', minHeight: 230, display: 'flex', flexDirection: 'column', p: 2 }}>
                                                <Typography variant='caption' sx={{ fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.68rem', textAlign: 'center', mb: 1.5, display: 'block' }}>
                                                    {t('Works by data source')}
                                                </Typography>
                                                {renderSrcBars(countBySrc, totalItems)}
                                            </Paper>

                                            {/* Chart 3: Materials by data source */}
                                            <Paper elevation={0} sx={{ flex: 1, border: '1px solid #d0f0f4', borderRadius: 3, background: '#fff', minHeight: 230, display: 'flex', flexDirection: 'column', p: 2 }}>
                                                <Typography variant='caption' sx={{ fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.68rem', textAlign: 'center', mb: 1.5, display: 'block' }}>
                                                    {t('Materials by data source')}
                                                </Typography>
                                                {totalMatItems === 0 ? (
                                                    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                        <Typography variant='body2' color='text.secondary'>{t('No data')}</Typography>
                                                    </Box>
                                                ) : renderSrcBars(matCountBySrc, totalMatItems)}
                                            </Paper>

                                            {/* Chart 4: Cost per 1 m² */}
                                            <Paper elevation={0} sx={{ flex: 1, border: '1px solid #d0f0f4', borderRadius: 3, background: '#fff', minHeight: 230, display: 'flex', flexDirection: 'column', p: 2 }}>
                                                <Typography variant='caption' sx={{ fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.68rem', textAlign: 'center', mb: 1.5, display: 'block' }}>
                                                    {t('Cost per 1 m²')}
                                                </Typography>
                                                {(!estTotal && !actTotal) ? (
                                                    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                        <Typography variant='body2' color='text.secondary'>{t('No data')}</Typography>
                                                    </Box>
                                                ) : (
                                                    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-around', gap: 1 }}>
                                                        {[{ label: t('Estimate'), value: estM2 ?? (estTotal > 0 ? estTotal : null), c1: '#00CCDD', c2: '#00899B', barPct: 100 },
                                                          { label: t('Market'),   value: actM2 ?? (actTotal > 0 ? actTotal : null), c1: '#4EE89A', c2: '#1CA461', barPct: maxM2 > 0 && (actM2 ?? actTotal) > 0 ? Math.min(100, ((actM2 ?? actTotal) / maxM2) * 100) : 0 },
                                                        ].map(({ label, value, c1, c2, barPct }) => (
                                                            <Box key={label}>
                                                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                                                                    <Typography sx={{ fontSize: '0.72rem', fontWeight: 600, color: '#6b7280' }}>{label}</Typography>
                                                                    <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, background: `linear-gradient(90deg, ${c1}, ${c2})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                                                                        {value !== null ? (area ? fmtAMD(value) + ' / m²' : fmtAMD(value)) : '—'}
                                                                    </Typography>
                                                                </Box>
                                                                <Box sx={{ height: 10, bgcolor: '#f3f4f6', borderRadius: 4, overflow: 'hidden' }}>
                                                                    <Box sx={{ height: '100%', borderRadius: 4, background: `linear-gradient(90deg, ${c1}99, ${c2})`, width: `${value !== null ? barPct : 0}%`, transition: 'width 0.4s ease' }} />
                                                                </Box>
                                                            </Box>
                                                        ))}
                                                        {m2DiffPct !== null && (
                                                            <Typography sx={{ fontSize: '0.65rem', color: m2DiffPct <= 0 ? '#1CA461' : '#c62828', textAlign: 'right', mt: 0.5, fontWeight: 600 }}>
                                                                {m2DiffPct >= 0 ? '+' : ''}{m2DiffPct.toFixed(1)}%
                                                            </Typography>
                                                        )}
                                                        {!area && estTotal > 0 && (
                                                            <Typography sx={{ fontSize: '0.65rem', color: '#bbb', textAlign: 'right', mt: 0.5 }}>{t('Based on estimate area')}</Typography>
                                                        )}
                                                    </Box>
                                                )}
                                            </Paper>

                                    </Box>
                                );
                            })()}
                        </Box>
                    )}

                    {/* Table tab */}
                    {activeTab === 'table' && (
                        <Box sx={{ pt: 2 }}>
                            {!detailLoading && !linkedEstimateName && (
                                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 8, gap: 1.5, color: 'text.secondary' }}>
                                    <TableChartOutlinedIcon sx={{ fontSize: 48, opacity: 0.2 }} />
                                    <Typography sx={{ fontSize: '0.9rem' }}>Նախ կցեք նախահաշիվ «Ընդհանուր» ներդիրում</Typography>
                                </Box>
                            )}
                            {detailLoading && (
                                <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={28} /></Box>
                            )}
                            {!detailLoading && linkedEstimateName && rows.length === 0 && (
                                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                                    <Typography sx={{ fontSize: '0.88rem', color: 'text.secondary' }}>Տողեր չկան</Typography>
                                </Box>
                            )}
                            {rows.length > 0 && (() => {
                                const sections: string[] = [];
                                const subsMap = new Map<string, string[]>();
                                for (const r of rows) {
                                    const sec = r.sectionName || '';
                                    const sub = r.subsectionName || '';
                                    if (!sections.includes(sec)) sections.push(sec);
                                    if (!subsMap.has(sec)) subsMap.set(sec, []);
                                    const subs = subsMap.get(sec)!;
                                    if (!subs.includes(sub)) subs.push(sub);
                                }
                                let rowCounter = 0;
                                return (
                                    <Box sx={{ overflowX: 'auto', borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', background: '#fff' }}>
                                        <table style={{ tableLayout: 'fixed', borderCollapse: 'collapse', width: '100%', minWidth: 900 }}>
                                            <colgroup>
                                                <col style={{ width: 44 }} />
                                                <col style={{ width: 240 }} />
                                                <col style={{ width: 60 }} />
                                                <col style={{ width: 70 }} />
                                                <col style={{ width: 100 }} />
                                                <col style={{ width: 100 }} />
                                                <col style={{ width: 70 }} />
                                                <col style={{ width: 100 }} />
                                                <col style={{ width: 100 }} />
                                            </colgroup>
                                            <thead>
                                                <tr>
                                                    <th rowSpan={2} style={thStyle({ textAlign: 'center', verticalAlign: 'middle' })}>#</th>
                                                    <th rowSpan={2} style={thStyle({ textAlign: 'left', verticalAlign: 'middle' })}>Աշխատանքի անվանումը</th>
                                                    <th rowSpan={2} style={thStyle({ textAlign: 'center', verticalAlign: 'middle' })}>Միավոր</th>
                                                    <th colSpan={3} style={thStyle({ textAlign: 'center', borderLeft: GSEP, color: mainPrimaryColor })}>Նախահաշիվ</th>
                                                    <th colSpan={3} style={thStyle({ textAlign: 'center', borderLeft: GSEP, color: '#e67e22' })}>Շուկայական արժեք</th>
                                                </tr>
                                                <tr>
                                                    <th style={thStyle({ textAlign: 'center', fontSize: '0.7rem', color: '#9ca3af', borderLeft: GSEP })}>քանակ</th>
                                                    <th style={thStyle({ textAlign: 'center', fontSize: '0.7rem', color: '#9ca3af' })}>Միավորի արժեք</th>
                                                    <th style={thStyle({ textAlign: 'center', fontSize: '0.7rem', color: '#9ca3af' })}>Ընդհանուր</th>
                                                    <th style={thStyle({ textAlign: 'center', fontSize: '0.7rem', color: '#9ca3af', borderLeft: GSEP })}>քանակ</th>
                                                    <th style={thStyle({ textAlign: 'center', fontSize: '0.7rem', color: '#9ca3af' })}>Միավորի արժեք</th>
                                                    <th style={thStyle({ textAlign: 'center', fontSize: '0.7rem', color: '#9ca3af' })}>Ընդհանուր</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {sections.map((sec, si) => {
                                                    const subs = subsMap.get(sec) ?? [];
                                                    return (
                                                        <React.Fragment key={`sec-${si}`}>
                                                            {sec && (
                                                                <tr>
                                                                    <td colSpan={NCOLS} style={tdStyle({ fontWeight: 700, fontSize: '0.78rem', color: '#00818f', paddingLeft: 12, paddingTop: si > 0 ? 18 : 10, paddingBottom: 4, letterSpacing: '0.05em', textTransform: 'uppercase' as const, borderBottom: '1px solid #d6eef1', backgroundColor: '#f9feff' })}>
                                                                        {si + 1}. {sec}
                                                                    </td>
                                                                </tr>
                                                            )}
                                                            {subs.map((sub, subI) => {
                                                                const subRows = rows.filter(r => (r.sectionName || '') === sec && (r.subsectionName || '') === sub);
                                                                return (
                                                                    <React.Fragment key={`sub-${si}-${subI}`}>
                                                                        {sub && (
                                                                            <tr>
                                                                                <td colSpan={NCOLS} style={tdStyle({ paddingLeft: 24, paddingTop: 8, paddingBottom: 4, color: '#6b7280', fontSize: '0.77rem', fontWeight: 500, borderBottom: '1px solid #f0f2f4' })}>
                                                                                    {si + 1}.{subI + 1}. {sub}
                                                                                </td>
                                                                            </tr>
                                                                        )}
                                                                        {subRows.map(row => {
                                                                            const globalIdx = rows.indexOf(row);
                                                                            const estUnitFull = row.estimatedUnitCost + (row.estimatedMaterialUnitCost ?? 0);
                                                                            const estTotal = estUnitFull * row.quantity;
                                                                            const actUnitFull = (row.unitCostSource === 'library' || row.unitCostSource === 'market')
                                                                                ? (row.actualUnitCost ?? 0) + (row.actualMaterialUnitCost ?? row.estimatedMaterialUnitCost ?? 0)
                                                                                : row.actualUnitCost;
                                                                            const actTotal = actUnitFull !== null && actUnitFull > 0 ? actUnitFull * row.quantity : null;
                                                                            rowCounter++;
                                                                            return (
                                                                                <tr key={globalIdx} style={{ backgroundColor: '#fff' }}
                                                                                    onMouseEnter={e => { (e.currentTarget as HTMLTableRowElement).style.backgroundColor = '#f8fdfe'; }}
                                                                                    onMouseLeave={e => { (e.currentTarget as HTMLTableRowElement).style.backgroundColor = '#fff'; }}
                                                                                >
                                                                                    <td style={tdStyle({ textAlign: 'center', color: '#bbb', fontSize: '0.74rem', padding: '4px 2px' })}>
                                                                                        <span style={{ display: 'block' }}>{rowCounter}</span>
                                                                                        <Tooltip title='Տեղափոխել' placement='right'>
                                                                                            <span style={{ cursor: 'pointer', color: '#c4c9d4', display: 'inline-flex' }}
                                                                                                onClick={e => { e.stopPropagation(); openMovePopover(row, e.currentTarget as HTMLElement); }}>
                                                                                                <DriveFileMoveOutlinedIcon style={{ fontSize: 14 }} />
                                                                                            </span>
                                                                                        </Tooltip>
                                                                                    </td>
                                                                                    <td style={tdStyle({ whiteSpace: 'normal' })}>
                                                                                        <span style={{ fontSize: '0.82rem', fontWeight: 500, color: '#111' }}>{row.laborOfferItemName}</span>
                                                                                        {(detail?.subcontracts ?? []).some(s => s.rowKey === (row.estimateRowId ?? row.laborItemId)) && (
                                                                                            <Chip label={'Ենթակապալ'} size='small' sx={{ ml: 0.75, height: 18, fontSize: '0.6rem', bgcolor: 'rgba(0,105,92,0.1)', color: '#00695c', fontWeight: 700, '& .MuiChip-label': { px: 0.75 } }} />
                                                                                        )}
                                                                                    </td>
                                                                                    <td style={tdStyle({ textAlign: 'center', color: '#888', fontSize: '0.78rem' })}>{row.unitSymbol}</td>
                                                                                    <td style={tdStyle({ textAlign: 'center', color: '#777', borderLeft: GSEP })}>{row.quantity.toLocaleString()}</td>
                                                                                    <td style={tdStyle({ textAlign: 'center', color: '#555' })}>{estUnitFull > 0 ? Math.round(estUnitFull).toLocaleString() : '—'}</td>
                                                                                    <td style={tdStyle({ textAlign: 'center', fontWeight: 500, color: '#333' })}>{estTotal > 0 ? Math.round(estTotal).toLocaleString() : '—'}</td>
                                                                                    <td style={tdStyle({ textAlign: 'center', color: '#777', borderLeft: GSEP })}>{row.quantity.toLocaleString()}</td>
                                                                                    <td style={tdStyle({ textAlign: 'center', color: '#555' })}>
                                                                                        {actUnitFull !== null && actUnitFull > 0 ? (
                                                                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                                                                                                {Math.round(actUnitFull).toLocaleString()}
                                                                                                {estUnitFull > 0 && (Math.round(actUnitFull) === Math.round(estUnitFull)
                                                                                                    ? <CheckIcon sx={{ fontSize: 16, color: 'warning.main' }} />
                                                                                                    : Math.round(actUnitFull) > Math.round(estUnitFull)
                                                                                                        ? <NorthEastIcon sx={{ fontSize: 16, color: 'error.main' }} />
                                                                                                        : <SouthWestIcon sx={{ fontSize: 16, color: 'success.main' }} />
                                                                                                )}
                                                                                            </span>
                                                                                        ) : '—'}
                                                                                    </td>
                                                                                    <td style={tdStyle({ textAlign: 'center', fontWeight: 500, color: '#333', cursor: 'pointer' })}
                                                                                        onClick={e => { setCostTreeAnchor(e.currentTarget); setCostTreeRow(row); }}>
                                                                                        {actTotal !== null && actTotal > 0 ? Math.round(actTotal).toLocaleString() : '—'}
                                                                                    </td>
                                                                                </tr>
                                                                            );
                                                                        })}
                                                                    </React.Fragment>
                                                                );
                                                            })}
                                                        </React.Fragment>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </Box>
                                );
                            })()}
                        </Box>
                    )}

                    {/* Works tab */}
                    {activeTab === 'works' && (
                        <Box sx={{ pt: 2, pb: 2 }}>
                            {(detailLoading || laborGroupsLoading) && <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={28} /></Box>}
                            {!detailLoading && !linkedEstimateName && (
                                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 8, gap: 1.5, color: 'text.secondary' }}>
                                    <EngineeringIcon sx={{ fontSize: 48, opacity: 0.2 }} />
                                    <Typography sx={{ fontSize: '0.9rem' }}>Նախ կցեք նախահաշիվ «Ընդհանուր» ներդիրում</Typography>
                                </Box>
                            )}
                            {linkedEstimateName && !laborGroupsLoading && laborGroups.length > 0 && (() => {
                                const totalCost = laborGroups.reduce((s, g) => s + g.totalCost, 0);
                                const pct = (cost: number) => totalCost > 0 ? ((cost / totalCost) * 100).toFixed(2) + '%' : '0%';
                                return (
                                    <Table size='small' sx={{ '& .MuiTableCell-root': { borderColor: '#f0f0f0' } }}>
                                        <TableHead><TableRow sx={{ backgroundColor: '#f9f9f9' }}>
                                            <TableCell sx={{ fontWeight: 600, pl: 1.5 }}>{t('Name')}</TableCell>
                                            <TableCell align='center' sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{t('Unit')}</TableCell>
                                            <TableCell align='center' sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{t('Quantity')}</TableCell>
                                            <TableCell align='right' sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>Ընդհանուր</TableCell>
                                            <TableCell align='right' sx={{ fontWeight: 600, width: 60 }}>%</TableCell>
                                        </TableRow></TableHead>
                                        <TableBody>
                                            {laborGroups.map(group => {
                                                const isOpen = !!laborExpanded[group.laborItemId];
                                                return (
                                                    <React.Fragment key={group.laborItemId}>
                                                        <TableRow onClick={() => setLaborExpanded(p => ({ ...p, [group.laborItemId]: !p[group.laborItemId] }))} sx={{ cursor: 'pointer', backgroundColor: '#fafafa', '&:hover': { backgroundColor: '#f0f9fb' } }}>
                                                            <TableCell sx={{ pl: 1, py: 1.5 }}>
                                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                                    {isOpen ? <ExpandLessIcon fontSize='small' sx={{ color: 'text.secondary', fontSize: 18 }} /> : <ExpandMoreIcon fontSize='small' sx={{ color: 'text.secondary', fontSize: 18 }} />}
                                                                    <Typography variant='body2' sx={{ fontWeight: 500 }}>
                                                                        {group.fullCode && <Box component='span' sx={{ color: mainPrimaryColor, mr: 1 }}>{group.fullCode}</Box>}
                                                                        {group.name}
                                                                    </Typography>
                                                                </Box>
                                                            </TableCell>
                                                            <TableCell align='center' sx={{ py: 1.5, color: 'text.secondary' }}>{group.unitSymbol}</TableCell>
                                                            <TableCell align='center' sx={{ py: 1.5 }}>{group.totalQuantity.toLocaleString(undefined, { maximumFractionDigits: 1 })}</TableCell>
                                                            <TableCell align='right' sx={{ py: 1.5, fontWeight: 500 }}>{Math.round(group.totalCost).toLocaleString()} AMD</TableCell>
                                                            <TableCell align='right' sx={{ py: 1.5, color: 'text.secondary', fontSize: '0.8rem' }}>{pct(group.totalCost)}</TableCell>
                                                        </TableRow>
                                                        {isOpen && group.items.map((item, idx) => (
                                                            <TableRow key={String(item._id)} sx={{ '&:hover': { backgroundColor: '#f5fdfe' } }}>
                                                                <TableCell sx={{ pl: 5, py: 1.5 }}><Typography variant='body2' color='text.secondary'>{idx + 1}. {item.laborOfferItemName || item.catalogName}</Typography></TableCell>
                                                                <TableCell align='center' sx={{ color: 'text.secondary', py: 1.5 }}>{item.unitSymbol}</TableCell>
                                                                <TableCell align='center' sx={{ color: 'text.secondary', py: 1.5 }}>{Number(item.quantity ?? 0).toLocaleString(undefined, { maximumFractionDigits: 1 })}</TableCell>
                                                                <TableCell align='right' sx={{ color: 'text.secondary', py: 1.5 }}>{Math.round(item.cost).toLocaleString()} AMD</TableCell>
                                                                <TableCell align='right' sx={{ color: 'text.secondary', fontSize: '0.8rem', py: 1.5 }}>{pct(item.cost)}</TableCell>
                                                            </TableRow>
                                                        ))}
                                                    </React.Fragment>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                );
                            })()}
                        </Box>
                    )}

                    {/* Materials tab */}
                    {activeTab === 'materials' && (
                        <Box sx={{ pt: 2, pb: 2 }}>
                            {(detailLoading || matGroupsLoading) && <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={28} /></Box>}
                            {!detailLoading && !linkedEstimateName && (
                                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 8, gap: 1.5, color: 'text.secondary' }}>
                                    <CategoryOutlinedIcon sx={{ fontSize: 48, opacity: 0.2 }} />
                                    <Typography sx={{ fontSize: '0.9rem' }}>Նախ կցեք նախահաշիվ «Ընդհանուր» ներդիրում</Typography>
                                </Box>
                            )}
                            {linkedEstimateName && !matGroupsLoading && matGroups.length > 0 && (() => {
                                const totalCost = matGroups.reduce((s, g) => s + g.totalCost, 0);
                                const pct = (cost: number) => totalCost > 0 ? ((cost / totalCost) * 100).toFixed(2) + '%' : '0%';
                                return (
                                    <Table size='small' sx={{ '& .MuiTableCell-root': { borderColor: '#f0f0f0' } }}>
                                        <TableHead><TableRow sx={{ backgroundColor: '#f9f9f9' }}>
                                            <TableCell sx={{ fontWeight: 600, pl: 1.5 }}>{t('Name')}</TableCell>
                                            <TableCell align='center' sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{t('Unit')}</TableCell>
                                            <TableCell align='center' sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{t('Quantity')}</TableCell>
                                            <TableCell align='right' sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>Ընդհանուր</TableCell>
                                            <TableCell align='right' sx={{ fontWeight: 600, width: 60 }}>%</TableCell>
                                        </TableRow></TableHead>
                                        <TableBody>
                                            {matGroups.map(group => {
                                                const isOpen = !!matExpanded[group.materialItemId];
                                                return (
                                                    <React.Fragment key={group.materialItemId}>
                                                        <TableRow onClick={() => setMatExpanded(p => ({ ...p, [group.materialItemId]: !p[group.materialItemId] }))} sx={{ cursor: 'pointer', backgroundColor: '#fafafa', '&:hover': { backgroundColor: '#f0f9fb' } }}>
                                                            <TableCell sx={{ pl: 1, py: 1.5 }}>
                                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                                    {isOpen ? <ExpandLessIcon fontSize='small' sx={{ color: 'text.secondary', fontSize: 18 }} /> : <ExpandMoreIcon fontSize='small' sx={{ color: 'text.secondary', fontSize: 18 }} />}
                                                                    <Typography variant='body2' sx={{ fontWeight: 500 }}>
                                                                        {group.materialFullCode && <Box component='span' sx={{ color: mainPrimaryColor, mr: 1 }}>{group.materialFullCode}</Box>}
                                                                        {group.materialName}
                                                                    </Typography>
                                                                </Box>
                                                            </TableCell>
                                                            <TableCell align='center' sx={{ py: 1.5, color: 'text.secondary' }}>{group.unitSymbol}</TableCell>
                                                            <TableCell align='center' sx={{ py: 1.5 }}>{group.totalQuantity.toLocaleString(undefined, { maximumFractionDigits: 3 })}</TableCell>
                                                            <TableCell align='right' sx={{ py: 1.5, fontWeight: 500 }}>{Math.round(group.totalCost).toLocaleString()} AMD</TableCell>
                                                            <TableCell align='right' sx={{ py: 1.5, color: 'text.secondary', fontSize: '0.8rem' }}>{pct(group.totalCost)}</TableCell>
                                                        </TableRow>
                                                        {isOpen && group.items.map((item, idx) => (
                                                            <TableRow key={String(item._id)} sx={{ '&:hover': { backgroundColor: '#f5fdfe' } }}>
                                                                <TableCell sx={{ pl: 5, py: 1.5 }}><Typography variant='body2' color='text.secondary'>{idx + 1}. {item.materialOfferItemName || item.materialCatalogName}</Typography></TableCell>
                                                                <TableCell align='center' sx={{ color: 'text.secondary', py: 1.5 }}>{item.unitSymbol}</TableCell>
                                                                <TableCell align='center' sx={{ color: 'text.secondary', py: 1.5 }}>{Number(item.quantity ?? 0).toLocaleString(undefined, { maximumFractionDigits: 3 })}</TableCell>
                                                                <TableCell align='right' sx={{ color: 'text.secondary', py: 1.5 }}>{Math.round(item.cost).toLocaleString()} AMD</TableCell>
                                                                <TableCell align='right' sx={{ color: 'text.secondary', fontSize: '0.8rem', py: 1.5 }}>{pct(item.cost)}</TableCell>
                                                            </TableRow>
                                                        ))}
                                                    </React.Fragment>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                );
                            })()}
                        </Box>
                    )}
                </TabContext>


                {/* Move row popover */}
                <Popover
                    open={Boolean(moveAnchor)}
                    anchorEl={moveAnchor}
                    onClose={() => { setMoveAnchor(null); setMovingRow(null); }}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                    transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                    PaperProps={{ sx: { p: 2, borderRadius: 2, boxShadow: '0 4px 20px rgba(0,0,0,0.12)', minWidth: 280 } }}
                >
                    <Typography sx={{ fontWeight: 600, fontSize: '0.85rem', mb: 1.5, color: '#374151' }}>Տեղափոխել</Typography>
                    <Autocomplete
                        freeSolo
                        options={[...new Set(rows.map((r: KutakayinRow) => r.sectionName).filter(Boolean))]}
                        value={moveSection}
                        onInputChange={(_, v) => setMoveSection(v)}
                        renderInput={(params) => <TextField {...params} size='small' label='Բաժին' sx={{ mb: 1.5 }} />}
                        size='small'
                    />
                    <Autocomplete
                        freeSolo
                        options={[...new Set(rows.filter((r: KutakayinRow) => !moveSection || r.sectionName === moveSection).map((r: KutakayinRow) => r.subsectionName).filter(Boolean))]}
                        value={moveSubsection}
                        onInputChange={(_, v) => setMoveSubsection(v)}
                        renderInput={(params) => <TextField {...params} size='small' label='Ենթաբաժին' sx={{ mb: 2 }} />}
                        size='small'
                    />
                    <Button onClick={commitMove} variant='contained' size='small' sx={{ bgcolor: mainPrimaryColor, '&:hover': { bgcolor: '#00818f' } }}>OK</Button>
                </Popover>
                <ChooseEstimationDialog
                    open={pickEstimateOpen}
                    onClose={() => setPickEstimateOpen(false)}
                    onSelect={async (est) => {
                        setPickEstimateOpen(false);
                        setLaborGroups([]);
                        setMatGroups([]);
                        const result = await Api.requestSession<{ estimateName: string; rows: KutakayinRow[] }>({
                            command: 'kutakayin/set_estimate',
                            args: { id: selectedId, estimateId: est._id, estimateName: est.name },
                        });
                        setDetail(prev => prev
                            ? { ...prev, estimateId: est._id, estimateName: est.name, rows: result?.rows ?? [] }
                            : { _id: selectedId!, name: record?.name ?? '', estimateId: est._id, estimateName: est.name, rows: result?.rows ?? [], createdAt: '' }
                        );
                        setRecords(prev => prev.map(r => r._id === selectedId ? { ...r, estimateId: est._id, estimateName: est.name } : r));
                    }}
                />

            {/* Subcontract Modal */}
            <Dialog open={subcontractOpen} onClose={() => setSubcontractOpen(false)} maxWidth='md' fullWidth PaperProps={{ sx: { borderRadius: 2 } }}>
                <DialogTitle sx={{ pb: 1, fontWeight: 700 }}>{'Ենթակապալ'}</DialogTitle>
                <DialogContent dividers sx={{ p: 0 }}>
                    <Box sx={{ display: 'flex', gap: 0, minHeight: 420, maxHeight: 580, overflow: 'hidden' }}>
                        <Box sx={{ flex: `0 0 ${leftWidth}px`, overflowY: 'auto', minWidth: 140 }}>
                            <Typography variant='body2' sx={{ fontWeight: 600, px: 2, py: 1.5, color: 'text.secondary', borderBottom: '1px solid', borderColor: 'divider', position: 'sticky', top: 0, background: '#fff', zIndex: 1 }}>{'Աշխատանքներ'}</Typography>
                            <List disablePadding>
                                {subcontractState.map((s, i) => (
                                    <React.Fragment key={s.rowKey}>
                                        <ListItem disablePadding>
                                            <ListItemButton onClick={() => setSubcontractState(prev => prev.map((p, j) => j === i ? { ...p, checked: !p.checked } : p))} sx={{ px: 2, py: 1 }}>
                                                <Checkbox checked={s.checked} size='small' sx={{ mr: 1, color: '#00695c', '&.Mui-checked': { color: '#00695c' } }} />
                                                <ListItemText primary={s.rowName} primaryTypographyProps={{ variant: 'body2', sx: { fontWeight: s.checked ? 600 : 400, fontSize: '0.78rem' } }} />
                                            </ListItemButton>
                                        </ListItem>
                                        <Divider />
                                    </React.Fragment>
                                ))}
                            </List>
                        </Box>
                        <Box
                            sx={{ width: 5, flexShrink: 0, cursor: 'col-resize', bgcolor: '#e8f4f6', '&:hover': { bgcolor: '#00695c', opacity: 0.35 }, transition: 'background-color 0.15s', userSelect: 'none' }}
                            onMouseDown={e => {
                                const sx = e.clientX;
                                const sw = leftWidth;
                                const onMove = (ev: MouseEvent) => setLeftWidth(Math.max(140, Math.min(500, sw + ev.clientX - sx)));
                                const onUp = () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); };
                                document.addEventListener('mousemove', onMove);
                                document.addEventListener('mouseup', onUp);
                            }}
                        />
                        <Box sx={{ flex: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                            {subcontractState.filter(s => s.checked).length === 0 ? (
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, mt: 6 }}>
                                    <Typography variant='body2' color='text.secondary' sx={{ textAlign: 'center' }}>{'Ընտրել Աշխատանքներ'}</Typography>
                                </Box>
                            ) : subcontractState.filter(s => s.checked).map((s) => {
                                const idx = subcontractState.findIndex(p => p.rowKey === s.rowKey);
                                const best = cheapestOffers.find(o => o.laborItemId === s.laborItemId);
                                return (
                                    <Box key={s.rowKey} sx={{ p: 1.5, border: '1px solid #e0f2f1', borderRadius: 2, bgcolor: '#f9fefd' }}>
                                        <Typography variant='body2' sx={{ fontWeight: 600, mb: 1.5, fontSize: '0.8rem', color: '#00695c' }}>{s.rowName}</Typography>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
                                            <TextField
                                                type='number'
                                                size='small'
                                                label={'Ենթակապալ Ծավալ'}
                                                value={s.volume}
                                                onChange={e => {
                                                    const v = parseFloat(e.target.value);
                                                    if (!isNaN(v) && v > 0) setSubcontractState(prev => prev.map((p, j) => j === idx ? { ...p, volume: v } : p));
                                                }}
                                                inputProps={{ min: 0.001, step: 0.001 }}
                                                sx={{ width: 120, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                                            />
                                            <Typography sx={{ fontSize: '0.76rem', color: '#9ca3af', whiteSpace: 'nowrap' }}>/ {s.rowQuantity.toLocaleString()} {s.unitSymbol}</Typography>
                                            {best && (
                                                <Chip
                                                    size='small'
                                                    label={`Լավագույն գին: ${best.price.toLocaleString()} AMD — ${best.companyName}`}
                                                    sx={{ bgcolor: '#e8f5e9', color: '#2e7d32', fontSize: '0.68rem', height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal', py: 0.5, lineHeight: 1.4 } }}
                                                />
                                            )}
                                        </Box>
                                        <Autocomplete
                                            freeSolo
                                            options={subcontractCompanies}
                                            getOptionLabel={opt => typeof opt === 'string' ? opt : opt.companyName}
                                            value={subcontractCompanies.find(c => String(c._id) === s.companyId) ?? (s.companyName || null)}
                                            onChange={(_, v) => {
                                                if (v === null) {
                                                    setSubcontractState(prev => prev.map((p, j) => j === idx ? { ...p, companyId: '', companyName: '' } : p));
                                                } else if (typeof v === 'string') {
                                                    setSubcontractState(prev => prev.map((p, j) => j === idx ? { ...p, companyId: '', companyName: v } : p));
                                                } else {
                                                    setSubcontractState(prev => prev.map((p, j) => j === idx ? { ...p, companyId: String((v as any)._id), companyName: (v as any).companyName } : p));
                                                }
                                            }}
                                            onInputChange={(_, v, reason) => {
                                                if (reason === 'input') setSubcontractState(prev => prev.map((p, j) => j === idx ? { ...p, companyId: '', companyName: v } : p));
                                            }}
                                            renderInput={params => <TextField {...params} size='small' label={'Կազմակերպություն'} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />}
                                            clearOnEscape
                                        />
                                        {best && !s.companyId && !s.companyName && (
                                            <Button
                                                size='small'
                                                variant='outlined'
                                                sx={{ mt: 0.75, fontSize: '0.72rem', borderRadius: 2, color: '#00897b', borderColor: '#b2dfdb', textTransform: 'none', py: 0.25 }}
                                                onClick={() => setSubcontractState(prev => prev.map((p, j) => j === idx ? { ...p, companyId: best!.companyId, companyName: best!.companyName } : p))}
                                            >
                                                {'Կիրառել'}: {best.companyName}
                                            </Button>
                                        )}
                                    </Box>
                                );
                            })}
                        </Box>
                    </Box>
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
                    <Button onClick={() => setSubcontractOpen(false)} sx={{ color: '#00695c' }}>{'Չեղարկել'}</Button>
                    <Button variant='contained' onClick={saveSubcontracts} disabled={savingSubcontracts}
                        sx={{ borderRadius: '20px', px: 3, bgcolor: '#00695c', '&:hover': { bgcolor: '#004d40' } }}>
                        {savingSubcontracts ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : 'Պահպանել'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Cost tree popover */}
            <Popover open={Boolean(costTreeAnchor)} anchorEl={costTreeAnchor} onClose={() => { setCostTreeAnchor(null); setCostTreeRow(null); }}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} transformOrigin={{ vertical: 'top', horizontal: 'center' }}
                PaperProps={{ sx: { borderRadius: 2, p: 2, minWidth: 260, boxShadow: '0 4px 20px rgba(0,0,0,0.12)' } }}>
                {costTreeRow && (() => {
                    const r = costTreeRow;
                    const estLabor = r.estimatedUnitCost * r.quantity;
                    const estMat = (r.estimatedMaterialUnitCost ?? 0) * r.quantity;
                    const estFull = estLabor + estMat;
                    const actLabor = (r.actualUnitCost ?? 0) * r.quantity;
                    const actMat = (r.unitCostSource === 'library' || r.unitCostSource === 'market') ? (r.actualMaterialUnitCost ?? r.estimatedMaterialUnitCost ?? 0) * r.quantity : 0;
                    const actFull = actLabor + actMat;
                    const sub = (detail?.subcontracts ?? []).find(s => s.rowKey === (r.estimateRowId ?? r.laborItemId));
                    return (
                        <Box>
                            <Typography variant='caption' sx={{ fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', mb: 1.5 }}>{r.laborOfferItemName}</Typography>
                            {[{ label: 'Ashxatanq (nakhahashiv)', est: estLabor, act: actLabor, c: '#00CCDD' }, { label: 'Nyuther (nakhahashiv)', est: estMat, act: actMat, c: '#FFB300' }].map(it => (
                                <Box key={it.label} sx={{ mb: 1 }}>
                                    <Typography sx={{ fontSize: '0.68rem', color: '#9ca3af', mb: 0.3 }}>{it.label}</Typography>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                                        <Typography sx={{ fontSize: '0.76rem', color: '#374151' }}>{Math.round(it.est).toLocaleString()}</Typography>
                                        <Typography sx={{ fontSize: '0.76rem', fontWeight: 600, color: it.c }}>{it.act > 0 ? Math.round(it.act).toLocaleString() : '—'}</Typography>
                                    </Box>
                                </Box>
                            ))}
                            <Divider sx={{ my: 1 }} />
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                                <Typography sx={{ fontSize: '0.76rem', fontWeight: 600 }}>Nakhahashiv</Typography>
                                <Typography sx={{ fontSize: '0.76rem', fontWeight: 700, color: mainPrimaryColor }}>{Math.round(estFull).toLocaleString()}</Typography>
                            </Box>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Typography sx={{ fontSize: '0.76rem', fontWeight: 600 }}>Shukayakan</Typography>
                                <Typography sx={{ fontSize: '0.76rem', fontWeight: 700, color: '#1CA461' }}>{actFull > 0 ? Math.round(actFull).toLocaleString() : '—'}</Typography>
                            </Box>
                            {sub && (
                                <Box sx={{ mt: 1.5, p: 1, bgcolor: 'rgba(0,105,92,0.07)', borderRadius: 1.5, border: '1px solid rgba(0,105,92,0.2)' }}>
                                    <Typography sx={{ fontSize: '0.7rem', fontWeight: 700, color: '#00695c' }}>Ենթակապալ</Typography>
                                    {sub.companyName && <Typography sx={{ fontSize: '0.68rem', color: '#6b7280', mt: 0.3 }}>{sub.companyName}</Typography>}
                                </Box>
                            )}
                        </Box>
                    );
                })()}
            </Popover>
            </PageContents>
        );
    }

    // List view
    if (loading) return (
        <PageContents title='Kutakayin Analytics'>
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>
        </PageContents>
    );

    if (records.length === 0) return (
        <PageContents title='Kutakayin Analytics'>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 180px)', gap: 2 }}>
                <FunctionsIcon sx={{ fontSize: 90, color: mainPrimaryColor, opacity: 0.25 }} />
                <Typography variant='h6' color='text.secondary' sx={{ fontWeight: 400 }}>{t('No analytics created yet')}</Typography>
                <PageButton
                    variant='outlined' label={t('Create')} size='large'
                    onClick={() => setCreateOpen(true)}
                    sx={{ borderRadius: '25px', height: '40px', mt: 1, '&:hover': { backgroundColor: mainPrimaryColor, color: '#fff', borderColor: mainPrimaryColor } }}
                />
            </Box>
            <KutakayinCreateDialog open={createOpen} onClose={() => setCreateOpen(false)} onCreate={handleCreate} />
        </PageContents>
    );

    return (
        <PageContents title='Kutakayin Analytics'>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <PageButton
                        variant='outlined' label={t('Create')}
                        onClick={() => setCreateOpen(true)}
                        sx={{ borderRadius: '25px', height: '36px', '&:hover': { backgroundColor: mainPrimaryColor, color: '#fff', borderColor: mainPrimaryColor } }}
                    />
                </Box>
                {records.map(rec => (
                    <Box
                        key={rec._id}
                        onClick={() => renamingId !== rec._id && router.push(`?id=${rec._id}`)}
                        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2.5, py: 1.5, borderRadius: 2, border: '1px solid #e0f5f7', backgroundColor: '#fafeff', cursor: renamingId === rec._id ? 'default' : 'pointer', transition: 'box-shadow 0.15s, border-color 0.15s', '&:hover': renamingId === rec._id ? {} : { boxShadow: '0 2px 12px rgba(0,171,190,0.12)', borderColor: mainPrimaryColor } }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flex: 1, minWidth: 0 }}>
                            <FunctionsIcon sx={{ color: mainPrimaryColor, opacity: 0.6, fontSize: 20, flexShrink: 0 }} />
                            {renamingId === rec._id ? (
                                <TextField
                                    value={renameValue}
                                    onChange={e => setRenameValue(e.target.value)}
                                    onBlur={() => commitRename(rec._id)}
                                    onKeyDown={e => { if (e.key === 'Enter') commitRename(rec._id); if (e.key === 'Escape') setRenamingId(null); }}
                                    onClick={e => e.stopPropagation()}
                                    autoFocus
                                    size='small'
                                    variant='outlined'
                                    sx={{ flex: 1, '& .MuiInputBase-input': { fontSize: '0.95rem', fontWeight: 600, py: '4px' } }}
                                />
                            ) : (
                                <Typography sx={{ fontWeight: 600, fontSize: '0.95rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{rec.name}</Typography>
                            )}
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0, ml: 1 }}>
                            <Tooltip title='Վերանվանել' placement='top'>
                                <IconButton size='small' onClick={e => startRename(rec, e)} sx={{ color: '#c4c9d4', '&:hover': { color: mainPrimaryColor } }}>
                                    <EditOutlinedIcon fontSize='small' />
                                </IconButton>
                            </Tooltip>
                            <Tooltip title={t('Delete')} placement='top'>
                                <IconButton size='small' onClick={e => handleDelete(rec._id, e)} sx={{ color: '#c4c9d4', '&:hover': { color: '#ef4444' } }}>
                                    <DeleteOutlineIcon fontSize='small' />
                                </IconButton>
                            </Tooltip>
                        </Box>
                    </Box>
                ))}
            </Box>
            <KutakayinCreateDialog open={createOpen} onClose={() => setCreateOpen(false)} onCreate={handleCreate} />
        </PageContents>
    );
}
