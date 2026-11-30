'use client';

import React, {useEffect, useState} from 'react';

import {Box, Button, Tab, Tooltip} from '@mui/material';
import {TabContext, TabList} from '@mui/lab';
import DownloadIcon from '@mui/icons-material/Download';

import {useTranslation} from 'react-i18next';

import PageContents from '../../components/PageContents';
import {MaterialItemDisplayData} from '../../data/material_display_data';
import {LaborItemDisplayData} from '../../data/labor_display_data';
import {usePermissions} from '../../api/auth';
import CatalogAccordionNew from '@/components/catalog/CatalogAccordionNew';
import ImgElement from '@/tsui/DomElements/ImgElement';

const TOOLBAR_ICON = '/images/icons/toolbar';

const TabLabel = ({ icon, label }: { icon: string; label: string }) => (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
        <ImgElement src={`${TOOLBAR_ICON}/${icon}`} sx={{ height: 18 }} />
        {label}
    </Box>
);

export default function CatalogsPage() {
    const {session, status, permissionsSet} = usePermissions();

    const [t] = useTranslation();
    type TabValue = 'labor' | 'material' | 'aggregated';

    const savedTab = typeof window !== 'undefined' ? (localStorage.getItem('selectedCatalogTab') as TabValue | null) : null;
    const defaultTab: TabValue = session?.user && permissionsSet?.has?.('CAT_LBR_VW') ? 'labor' : 'material';

    const [catalogItems, setCatalogItems] = useState<LaborItemDisplayData[] | MaterialItemDisplayData[] | null>(null);
    const [catalogType, setCatalogType] = useState<TabValue>(savedTab || defaultTab);
    const [value, setValue] = useState<TabValue>(savedTab || defaultTab);

    useEffect(() => {
        const storedTab = localStorage.getItem('selectedCatalogTab') as TabValue | null;
        if (!storedTab) {
            localStorage.setItem('selectedCatalogTab', defaultTab);
            setValue(defaultTab);
            setCatalogType(defaultTab);
        }
    }, [defaultTab]);

    const handleChange = (event: React.SyntheticEvent, newValue: TabValue) => {
        setValue(newValue);
        setCatalogType(newValue);
        setCatalogItems(null);
        localStorage.setItem('selectedCatalogTab', newValue);
    };

    return (
        <PageContents title='Catalogs'>
            {/* Single child: own layout with inner scroll so sticky works cleanly */}
            <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
                {/* Tabs row — sits at top, no sticky needed */}
                <TabContext value={value}>
                    <Box sx={{ borderBottom: 1, borderColor: 'divider', flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                        <TabList onChange={handleChange} sx={{ flex: 1 }}>
                            {session?.user && permissionsSet?.has?.('CAT_LBR_VW') && <Tab label={<TabLabel icon="works.svg" label={t('Labor')} />} value='labor' />}
                            {session?.user && permissionsSet?.has?.('CAT_MTRL_VW') && <Tab label={<TabLabel icon="materials.svg" label={t('Materials')} />} value='material' />}
                            {session?.user && <Tab label={<TabLabel icon="tools.svg" label={t('Aggregated')} />} value='aggregated' />}
                        </TabList>
                        {session?.user && permissionsSet?.has?.('CAT_LBR_VW') && (
                            <Tooltip title={t('Download Labor CSV')} placement='left'>
                                <Button
                                    size='small'
                                    startIcon={<DownloadIcon sx={{ fontSize: 16 }} />}
                                    href='/api/v1/catalog/export_csv?type=labor'
                                    target='_blank'
                                    rel='noopener noreferrer'
                                    sx={{ flexShrink: 0, fontSize: '0.75rem', textTransform: 'none', color: 'text.secondary' }}
                                >
                                    {t('Labor')} CSV
                                </Button>
                            </Tooltip>
                        )}
                        {session?.user && permissionsSet?.has?.('CAT_MTRL_VW') && (
                            <Tooltip title={t('Download Materials CSV')} placement='left'>
                                <Button
                                    size='small'
                                    startIcon={<DownloadIcon sx={{ fontSize: 16 }} />}
                                    href='/api/v1/catalog/export_csv?type=material'
                                    target='_blank'
                                    rel='noopener noreferrer'
                                    sx={{ mr: 1.5, flexShrink: 0, fontSize: '0.75rem', textTransform: 'none', color: 'text.secondary' }}
                                >
                                    {t('Materials')} CSV
                                </Button>
                            </Tooltip>
                        )}
                    </Box>
                </TabContext>

                {/* Inner scroll container — filter row sticks within here */}
                <Box sx={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
                    {!catalogItems && <CatalogAccordionNew key={catalogType} catalogType={catalogType} />}
                </Box>
            </Box>
        </PageContents>
    );
}
