'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Box, Typography, IconButton, Tooltip, CircularProgress, Tab } from '@mui/material';
import { TabContext, TabList } from '@mui/lab';
import StackedLineChartIcon from '@mui/icons-material/StackedLineChart';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import RequestQuoteOutlinedIcon from '@mui/icons-material/RequestQuoteOutlined';
import TableChartOutlinedIcon from '@mui/icons-material/TableChartOutlined';
import EngineeringIcon from '@mui/icons-material/Engineering';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import AddCardOutlinedIcon from '@mui/icons-material/AddCardOutlined';
import { useTranslation } from 'react-i18next';
import PageContents from '@/components/PageContents';
import { PageButton } from '@/tsui/Buttons/PageButton';
import { mainPrimaryColor } from '@/theme';
import * as Api from '@/api';
import KutakayinCreateDialog from './KutakayinCreateDialog';
import ChooseEstimationDialog from '@/app/analysis/structural/ChooseEstimationDialog';

interface KutakayinRecord {
    _id: string;
    name: string;
    estimateName?: string;
    createdAt: string;
}

export default function KutakayinPage() {
    const { t } = useTranslation();
    const router = useRouter();
    const searchParams = useSearchParams();
    const selectedId = searchParams.get('id');

    const [records, setRecords] = useState<KutakayinRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [createOpen, setCreateOpen] = useState(false);
    const [pickEstimateOpen, setPickEstimateOpen] = useState(false);

    useEffect(() => {
        Api.requestSession<KutakayinRecord[]>({ command: 'kutakayin/fetch_all' })
            .then(data => setRecords(data))
            .catch(() => {})
            .finally(() => setLoading(false));
    }, []);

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

    // Detail view
    if (selectedId) {
        const record = records.find(r => r._id === selectedId);
        const tabParam = searchParams.get('tab');
        const activeTab = tabParam && ['general', 'table', 'works', 'materials'].includes(tabParam) ? tabParam : 'general';
        const handleTabChange = (_: any, v: string) => {
            const p = new URLSearchParams(searchParams.toString());
            p.set('tab', v);
            router.replace(`?${p.toString()}`, { scroll: false });
        };
        return (
            <PageContents title={t('Kutakayin')}>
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
                    <Box sx={{ pt: 3 }}>
                        {activeTab === 'general' && (
                            <>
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
                            </Box>
                            {record?.estimateName && (
                                <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 1.2, bgcolor: '#f0fbfc', borderRadius: 2, border: '1px solid #c8eef2', maxWidth: 480 }}>
                                    <RequestQuoteOutlinedIcon sx={{ fontSize: 18, color: mainPrimaryColor, flexShrink: 0 }} />
                                    <Box sx={{ minWidth: 0 }}>
                                        <Typography sx={{ fontSize: '0.68rem', color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Նախահաշիվ</Typography>
                                        <Typography sx={{ fontSize: '0.88rem', fontWeight: 600, color: '#1a1a1a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{record.estimateName}</Typography>
                                    </Box>
                                </Box>
                            )}
                            </>
                        )}
                    </Box>
                </TabContext>
            <ChooseEstimationDialog
                open={pickEstimateOpen}
                onClose={() => setPickEstimateOpen(false)}
                onSelect={async (est) => {
                    setPickEstimateOpen(false);
                    await Api.requestSession({ command: 'kutakayin/set_estimate', args: { id: selectedId, estimateId: est._id, estimateName: est.name } });
                    setRecords(prev => prev.map(r => r._id === selectedId ? { ...r, estimateName: est.name } : r));
                }}
            />
            </PageContents>
        );
    }

    // List view
    if (loading) return (
        <PageContents title={t('Kutakayin')}>
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>
        </PageContents>
    );

    if (records.length === 0) return (
        <PageContents title={t('Kutakayin')}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 180px)', gap: 2 }}>
                <StackedLineChartIcon sx={{ fontSize: 90, color: mainPrimaryColor, opacity: 0.25 }} />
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
        <PageContents title={t('Kutakayin')}>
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
                        onClick={() => router.push(`?id=${rec._id}`)}
                        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2.5, py: 1.8, borderRadius: 2, border: '1px solid #e0f5f7', backgroundColor: '#fafeff', cursor: 'pointer', transition: 'box-shadow 0.15s, border-color 0.15s', '&:hover': { boxShadow: '0 2px 12px rgba(0,171,190,0.12)', borderColor: mainPrimaryColor } }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <StackedLineChartIcon sx={{ color: mainPrimaryColor, opacity: 0.6, fontSize: 20 }} />
                            <Typography sx={{ fontWeight: 600, fontSize: '0.95rem' }}>{rec.name}</Typography>
                        </Box>
                        <Tooltip title={t('Delete')} placement='top'>
                            <IconButton size='small' onClick={e => handleDelete(rec._id, e)} sx={{ color: '#c4c9d4', '&:hover': { color: '#ef4444' } }}>
                                <DeleteOutlineIcon fontSize='small' />
                            </IconButton>
                        </Tooltip>
                    </Box>
                ))}
            </Box>
            <KutakayinCreateDialog open={createOpen} onClose={() => setCreateOpen(false)} onCreate={handleCreate} />
        </PageContents>
    );
}
