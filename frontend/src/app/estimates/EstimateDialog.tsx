'use client';

import React, { useRef, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'next/navigation';

import { Dialog, DialogContent, DialogTitle, DialogActions, IconButton, Tabs, Tab, Box, Typography, Collapse, Stack, Switch, Button, Divider, Tooltip, TextField, InputAdornment, CircularProgress } from '@mui/material';

import CloseIcon from '@mui/icons-material/Close';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import TimelineIcon from '@mui/icons-material/Timeline';
import AddIcon from '@mui/icons-material/Add';
import ExtensionIcon from '@mui/icons-material/Extension';
import PrintIcon from '@mui/icons-material/Print';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import UndoIcon from '@mui/icons-material/Undo';
import RedoIcon from '@mui/icons-material/Redo';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PercentIcon from '@mui/icons-material/Percent';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import DownloadIcon from '@mui/icons-material/Download';
import UploadIcon from '@mui/icons-material/Upload';

import ImgElement from '@/tsui/DomElements/ImgElement';
import EstimateInfoAccordionContent from '@/components/estimate/EstimateInfoAccordionContent';

const TOOLBAR_ICON = '/images/icons/toolbar';
import EstimateThreeLevelNestedAccordion, { EstimateThreeLevelNestedAccordionRef } from '@/components/estimate/EstimateThreeLevelAccordion';
import SelectCompanyDialog, { CompanyOption } from '@/app/analysis/comparative/SelectCompanyDialog';
import SelectSharedEstimationDialog, { SharedEstimationSelection } from '@/app/analysis/comparative/SelectSharedEstimationDialog';
import ChronologicalDateRangeDialog from '@/app/analysis/chronological/ChronologicalDateRangeDialog';
import EstimateWorksListDialog from '@/components/estimate/EstimateWorksListDialog';
import EstimateMaterialsListDialog from '@/components/estimate/EstimateMaterialsListDialog';
import EstimateMoveWorksDialog from '@/components/estimate/EstimateMoveWorksDialog';
import EstimateAddToFavoritesDialog from '@/components/estimate/EstimateAddToFavoritesDialog';
import EstimateImportFromFavoritesDialog from '@/components/estimate/EstimateImportFromFavoritesDialog';

import ProgressIndicator from '@/tsui/ProgressIndicator';
import EstimateOtherExpensesAccordion from '@/components/estimate/EstimateOtherExpensesAccordion';

import { runPrintEstimate } from '@/lib/print_estimate';
import { usePermissions } from '@/api/auth';
import * as Api from '@/api';
import { confirmDialog } from '@/components/ConfirmationDialog';

interface EstimatePageDialogProps {
    estimateId: string;
    estimateTitle: string;
    onClose: () => void;
    onConfirm?: () => void;

    isOnlyEstInfo?: boolean;
    showBackButton?: boolean;
    disableUpdateData?: boolean;
    readOnly?: boolean;
}

export default function EstimatePageDialog(props: EstimatePageDialogProps) {
    const { t } = useTranslation();
    const { session, permissionsSet } = usePermissions();
    const router = useRouter();
    const dataUpdatedRef = useRef(false);
    const accordionRef = useRef<EstimateThreeLevelNestedAccordionRef>(null);
    const [activeTab, setActiveTab] = useState(0); // 0: Tools (hidden when isOnlyEstInfo→becomes GeneralInfo), 1: General Info, 2: Export
    const [toolbarOpen, setToolbarOpen] = useState(true);
    const [showWorksListDialog, setShowWorksListDialog] = useState(false);
    const [showMaterialsListDialog, setShowMaterialsListDialog] = useState(false);
    const [isSelectMode, setIsSelectMode] = useState(false);
    const [selectedLaborIds, setSelectedLaborIds] = useState<string[]>([]);
    const [showMoveDialog, setShowMoveDialog] = useState(false);
    const [showFavoritesDialog, setShowFavoritesDialog] = useState(false);
    const [showImportFromFavoritesDialog, setShowImportFromFavoritesDialog] = useState(false);
    const [comparativeModalOpen, setComparativeModalOpen] = useState(false);
    const [companyDialogOpen, setCompanyDialogOpen] = useState(false);
    const [sharedEstimationDialogOpen, setSharedEstimationDialogOpen] = useState(false);
    const [chronologicalDialogOpen, setChronologicalDialogOpen] = useState(false);
    const [exportConfigOpen, setExportConfigOpen] = useState(false);
    const [exportConfigTarget, setExportConfigTarget] = useState<'estimation' | 'boq'>('estimation');
    const [exportConfigFormat, setExportConfigFormat] = useState<'html' | 'word' | 'pdf' | 'excel'>('html');
    const [exportGroupMode, setExportGroupMode] = useState<'closed' | 'open'>('closed');
    const [exportOtherCostsMode, setExportOtherCostsMode] = useState<'separated' | 'included'>('separated');
    const [boqExpenses, setBoqExpenses] = useState<{ name: string; value: number }[]>([]);
    const [selectedCostNames, setSelectedCostNames] = useState<string[]>([]);
    const [updateDataModalOpen, setUpdateDataModalOpen] = useState(false);
    const csvImportInputRef = useRef<HTMLInputElement>(null);
    const [csvImporting, setCsvImporting] = useState(false);
    const [csvImportMsg, setCsvImportMsg] = useState<string | null>(null);

    const handleCsvExport = useCallback(() => {
        window.open(`/api/v1/estimate/export_csv?estimateId=${props.estimateId}`, '_blank');
    }, [props.estimateId]);

    const handleCsvImportChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        e.target.value = '';
        const ok = await confirmDialog(t('This will replace ALL existing items in this estimate. Continue?'));
        if (!ok) return;
        setCsvImporting(true);
        setCsvImportMsg(null);
        try {
            const formData = new FormData();
            formData.append('file', file);
            const res = await fetch(`/api/v1/estimate/import_csv?estimateId=${props.estimateId}`, { method: 'POST', body: formData });
            const data = await res.json();
            if (data.ok) {
                setCsvImportMsg(`${t('Imported')} ${data.importedCount} ${t('items')}${data.skippedCount > 0 ? ` (${data.skippedCount} ${t('skipped')})` : ''}`);
                if (props.onConfirm) props.onConfirm();
            } else {
                setCsvImportMsg(data.error?.message ?? t('Import failed'));
            }
        } catch {
            setCsvImportMsg(t('Import failed'));
        } finally {
            setCsvImporting(false);
        }
    }, [props.estimateId, props.onConfirm, t]);

    // const [progIndic, setProgIndic] = useState(false);

    const handleClose = () => {
        console.log(dataUpdatedRef.current);

        if (dataUpdatedRef.current) props.onConfirm?.();

        props.onClose();
    };

    // Callback for data updates coming from NestedAccordion
    const handleDataUpdated = (updated: boolean) => {
        dataUpdatedRef.current = true;
        // if (updated) {
        //     props.onConfirm?.();
        //     // setTimeout(() => {
        //     //     setRefreshKey(prevKey => prevKey + 1);
        //     //     setProgIndic(false);
        //     // }, 3000);
        // }
    };

    // Handler for Create Section button
    const handleCreateSection = () => {
        accordionRef.current?.openAddSectionDialog();
    };

    // Handler for Works List button
    const handleWorksListClick = () => {
        setShowWorksListDialog(true);
    };

    // Handler for Works List save
    const handleWorksListSave = () => {
        dataUpdatedRef.current = true;
    };

    const handleMaterialsListClick = () => {
        setShowMaterialsListDialog(true);
    };

    const handleMaterialsListSave = () => {
        dataUpdatedRef.current = true;
    };

    const handleSelectClick = () => {
        setIsSelectMode((prev) => {
            if (prev) setSelectedLaborIds([]); // clear selection when exiting select mode
            return !prev;
        });
    };

    const handleUpdate = () => {
        if (isSelectMode) {
            const selectedIds = accordionRef.current?.getSelectedLaborIds() ?? [];
            if (selectedIds.length > 0) {
                accordionRef.current?.calcMarketPrices(selectedIds);
                return;
            }
        }
        accordionRef.current?.calcMarketPrices();
    };

    const handleImportFromLibrary = () => {
        if (isSelectMode) {
            const selectedIds = accordionRef.current?.getSelectedLaborIds() ?? [];
            if (selectedIds.length > 0) {
                accordionRef.current?.importMyPrices(selectedIds);
                return;
            }
        }
        accordionRef.current?.importMyPrices();
    };

    const lastThreeDisabled = selectedLaborIds.length === 0 || !!props.readOnly;

    const handleFavoritesClick = () => {
        if (selectedLaborIds.length > 0) {
            // Has selection - Add to Favorites
            setShowFavoritesDialog(true);
        } else {
            // No selection - Import from Favorites
            setShowImportFromFavoritesDialog(true);
        }
    };

    const handleDeleteSelected = () => {
        if (selectedLaborIds.length === 0) return;
        confirmDialog(t('Delete N selected work(s)?', { count: selectedLaborIds.length })).then((result) => {
            if (!result.isConfirmed) return;
            Promise.all(
                selectedLaborIds.map((estimateLaborItemId) =>
                    Api.requestSession({ command: 'estimate/remove_labor_item', args: { estimateLaborItemId } })
                )
            ).then(() => {
                dataUpdatedRef.current = true;
                accordionRef.current?.refreshEverything(false);
            });
        });
    };

    const handleDuplicateSelected = () => {
        if (selectedLaborIds.length === 0) return;
        Promise.all(
            selectedLaborIds.map((estimatedLaborId) =>
                Api.requestSession({ command: 'estimate/duplicate_labor_item', args: { estimatedLaborId } })
            )
        ).then(() => {
            dataUpdatedRef.current = true;
            accordionRef.current?.refreshEverything(false);
        }).catch((err) => {
            console.error('duplicate_labor_item error:', err);
        });
    };

    const handleSetHidden = (hidden: boolean) => {
        if (selectedLaborIds.length === 0) return;
        Api.requestSession({
            command: 'estimate/set_labor_items_hidden',
            args: { estimateId: props.estimateId },
            json: { estimatedLaborIds: selectedLaborIds, hidden },
        }).then(async () => {
            dataUpdatedRef.current = true;
            await accordionRef.current?.refreshEverything(false);
            setSelectedLaborIds(prev => [...prev]);
        });
    };

    const selectedDetails = accordionRef.current?.getSelectedLaborDetails?.() ?? [];
    const anySelectedHidden = selectedDetails.some((d) => d.isHidden);
    const hideUnhideLabelKey = anySelectedHidden ? 'Unhide' : 'Hide';
    const handleHideUnhide = () => (anySelectedHidden ? handleSetHidden(false) : handleSetHidden(true));

    const handleFixValues = () => {
        if (selectedLaborIds.length === 0) return;
        Api.requestSession({
            command: 'estimate/fix_labor_values',
            args: { estimateId: props.estimateId },
            json: { estimatedLaborIds: selectedLaborIds },
        }).then(() => {
            dataUpdatedRef.current = true;
            accordionRef.current?.refreshEverything(false);
        });
    };

    const [adjustOpen, setAdjustOpen] = useState(false);
    const [adjustPct, setAdjustPct] = useState('');
    const [adjustScope, setAdjustScope] = useState<'labor' | 'materials' | 'both'>('both');
    const [adjusting, setAdjusting] = useState(false);

    const handleAdjustApply = async () => {
        const pct = parseFloat(adjustPct);
        if (isNaN(pct) || pct === 0) return;
        setAdjusting(true);
        try {
            await Api.requestSession({
                command: 'estimate/adjust_prices',
                args: { estimateId: props.estimateId },
                json: { percentage: pct, scope: adjustScope },
            });
            dataUpdatedRef.current = true;
            accordionRef.current?.refreshEverything(false);
            setAdjustOpen(false);
            setAdjustPct('');
        } finally {
            setAdjusting(false);
        }
    };

    const handleUndo = () => accordionRef.current?.undo();
    const handleRedo = () => accordionRef.current?.redo();

    // Download handlers
    const handleDownloadEstimation = (format: 'html' | 'word' | 'pdf' | 'excel') => {
        setExportConfigTarget('estimation');
        setExportConfigFormat(format);
        setExportConfigOpen(true);
    };

    const handleDownloadBoQ = (format: 'html' | 'word' | 'pdf') => {
        setExportConfigTarget('boq');
        setExportConfigFormat(format);
        setExportConfigOpen(true);
        Api.requestSession<{ name: string; value: number }[]>({
            command: 'estimate/get_other_expenses',
            args: { estimateId: props.estimateId },
        }).then(expenses => {
            const list = expenses ?? [];
            setBoqExpenses(list);
            setSelectedCostNames(list.map(e => e.name));
        }).catch(() => {});
    };

    const handleExportConfirm = () => {
        setExportConfigOpen(false);
        const commandMap = exportConfigTarget === 'estimation' ? {
            html:  'estimate/generate_html',
            word:  'estimate/generate_word',
            pdf:   'estimate/generate_pdf',
            excel: 'estimate/generate_excel',
        } : {
            html:  'estimate/generate_boq_html',
            word:  'estimate/generate_boq_word',
            pdf:   'estimate/generate_boq_pdf',
            excel: 'estimate/generate_boq_excel',
        };
        const exportArgs: Record<string, string> = {
            estimateId: props.estimateId,
            groupMode: exportGroupMode,
            otherCostsMode: exportConfigTarget === 'boq' ? 'included' : exportOtherCostsMode,
        };
        if (exportConfigTarget === 'boq' && boqExpenses.length > 0) {
            exportArgs.selectedCostNames = selectedCostNames.join(',');
        }
        window.open(
            Api.makeApiUrl({
                command: commandMap[exportConfigFormat],
                args: exportArgs,
            }),
            '_blank'
        );
    };

    return (
        <>
        <Dialog
            fullScreen
            open={true}
            onClose={(event, reason) => {
                if (reason !== 'backdropClick') {
                    handleClose();
                }
            }}
            // TransitionComponent={Transition}
            slotProps={{
                paper: {
                    style: {
                        padding: 5,
                        borderRadius: '12px',
                    },
                },
            }}
            sx={{
                '& .MuiDialog-container': {
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 5,
                },
            }}
        >
            <DialogTitle sx={{ m: 0, pt: 1, pb: 0 }} id='customized-dialog-title'>
                <Tooltip title={props.estimateTitle} placement='bottom' enterDelay={500}>
                    <Typography component='span' sx={{
                        display: '-webkit-box',
                        WebkitLineClamp: { xs: 2, sm: 10 },
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        fontSize: 'inherit',
                        fontWeight: 'inherit',
                        lineHeight: 'inherit',
                        cursor: 'default',
                    }}>
                        {props.estimateTitle}
                    </Typography>
                </Tooltip>
            </DialogTitle>

            {props.showBackButton && (
                <IconButton
                    aria-label='back'
                    onClick={handleClose}
                    sx={(theme) => ({
                        position: 'absolute',
                        left: 8,
                        top: 8,
                        color: theme.palette.grey[500],
                    })}
                >
                    <ArrowBackIcon />
                </IconButton>
            )}

            <IconButton
                aria-label='close'
                onClick={handleClose}
                sx={(theme) => ({
                    position: 'absolute',
                    right: 8,
                    top: 8,
                    color: theme.palette.grey[500],
                })}
            >
                <CloseIcon />
            </IconButton>

            <DialogContent onClick={(e) => {
                // Clear selection when clicking outside data grids (on blank areas)
                if (isSelectMode && selectedLaborIds.length > 0) {
                    const target = e.target as HTMLElement;
                    // Don't clear if clicking on toolbar buttons
                    if (target.closest('[data-toolbar="true"]')) {
                        return;
                    }
                    // Check if click is on DialogContent or its direct children (not on grids or their content)
                    if (target.classList.contains('MuiDialogContent-root') ||
                        target.closest('.MuiBox-root') && !target.closest('.MuiDataGrid-root')) {
                        accordionRef.current?.clearSelection();
                    }
                }
            }}>
                {/* Tabs */}
                <Box sx={{ display: 'flex', alignItems: 'flex-end', position: 'relative', mb: 0, '&::after': { content: '""', position: 'absolute', bottom: 0, left: 0, right: 0, height: '1px', backgroundColor: '#00ABBE', zIndex: 0 } }}>
                    <Tabs
                        value={activeTab}
                        onChange={(e, newValue) => {
                            setActiveTab(newValue);
                            if (!toolbarOpen) setToolbarOpen(true);
                        }}
                        variant="scrollable"
                        scrollButtons={false}
                        sx={{
                            flex: 1,
                            minHeight: 43,
                            height: 43,
                            '& .MuiTabs-indicator': {
                                display: 'none',
                            },
                            '& .MuiTab-root': {
                                borderTopLeftRadius: '8px',
                                borderTopRightRadius: '8px',
                                border: '1px solid rgba(0, 171, 190, 0.35)',
                                borderBottom: '1px solid transparent',
                                marginRight: '4px',
                                minHeight: 43,
                                height: 43,
                                padding: '12px 16px',
                            },
                            '& .Mui-selected': {
                                backgroundColor: toolbarOpen ? '#F5F9F9' : '#FFFFFF',
                                borderTop: '1px solid #00ABBE',
                                borderLeft: '1px solid #00ABBE',
                                borderRight: '1px solid #00ABBE',
                                borderBottom: 'none',
                                marginBottom: 0,
                                position: 'relative',
                                zIndex: 1,
                                color: '#000000 !important',
                                fontWeight: 700,
                            }
                        }}
                    >
                        {!props.isOnlyEstInfo && (
                            <Tab
                                label={
                                    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center' }}>
                                        <ImgElement src={`${TOOLBAR_ICON}/tools.svg`} sx={{ height: 20, mr: 1 }} />
                                        {t('Tools')}
                                    </Box>
                                }
                                sx={{ minHeight: 43, height: 43 }}
                            />
                        )}
                        <Tab
                            label={
                                <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center' }}>
                                    <ImgElement src={`${TOOLBAR_ICON}/info.svg`} sx={{ height: 20, mr: 1 }} />
                                    {t('General Info')}
                                </Box>
                            }
                            sx={{ minHeight: 43, height: 43 }}
                        />
                        {!props.isOnlyEstInfo && (
                            <Tab
                                label={
                                    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center' }}>
                                        <ImgElement src={`${TOOLBAR_ICON}/export.svg`} sx={{ height: 20, mr: 1 }} />
                                        {t('Export')}
                                    </Box>
                                }
                                sx={{ minHeight: 43, height: 43 }}
                            />
                        )}
                        {!props.isOnlyEstInfo && (
                            <Tab
                                label={
                                    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center' }}>
                                        <ShowChartIcon sx={{ height: 20, width: 20, mr: 1 }} />
                                        {t('Analytics')}
                                    </Box>
                                }
                                sx={{ minHeight: 43, height: 43 }}
                            />
                        )}
                    </Tabs>
                    <IconButton
                        onClick={() => setToolbarOpen((prev) => !prev)}
                        size="small"
                        sx={{
                            mb: 0.5,
                            ml: 0.5,
                            color: '#00ABBE',
                            transition: 'transform 0.3s',
                            '&:hover': { color: '#00ABBE' },
                        }}
                    >
                        {toolbarOpen ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
                    </IconButton>
                </Box>

                <Collapse in={toolbarOpen} timeout={300} easing="cubic-bezier(0.4, 0, 0.2, 1)">
                {/* Tools Tab Content */}
                {!props.isOnlyEstInfo && activeTab === 0 && (
                    <Box sx={{
                        mb: 2,
                        p: 1.5,
                        backgroundColor: '#F5F9F9',
                        border: '1px solid #00ABBE',
                        borderTop: 0,
                        borderRadius: '0 4px 4px 4px',
                        height: { xs: 'auto', xl: 130 },
                        overflow: 'visible',
                    }}>
                        <Box data-toolbar="true" sx={{
                            display: 'flex',
                            gap: 1.5,
                            flexWrap: { xs: 'wrap', xl: 'nowrap' },
                            justifyContent: 'center',
                            alignItems: 'center',
                            height: '100%',
                        }}>
                            {/* Tool buttons */}
                            {[
                                { labelKey: 'Create Section', icon: `${TOOLBAR_ICON}/add.svg`, onClick: handleCreateSection, disabled: !!props.readOnly },
                                {
                                    labelKey: selectedLaborIds.length > 0 ? 'Add to Favorites' : 'Favorites',
                                    icon: `${TOOLBAR_ICON}/favourites.svg`,
                                    onClick: handleFavoritesClick,
                                    disabled: !!props.readOnly,
                                },
                                { labelKey: 'Works List', icon: `${TOOLBAR_ICON}/works.svg`, onClick: handleWorksListClick, disabled: !!props.readOnly },
                                { labelKey: 'Materials List', icon: `${TOOLBAR_ICON}/materials.svg`, onClick: handleMaterialsListClick, disabled: !!props.readOnly },
                                { labelKey: 'Update Data', icon: `${TOOLBAR_ICON}/refresh.svg`, onClick: () => setUpdateDataModalOpen(true), disabled: props.disableUpdateData || !!props.readOnly },
                                { labelKey: 'Adjust Prices', iconNode: <PercentIcon sx={{ fontSize: 22 }} />, onClick: () => setAdjustOpen(true), disabled: !!props.readOnly },
                                { labelKey: 'Select', icon: `${TOOLBAR_ICON}/select.svg`, onClick: handleSelectClick, disabled: !!props.readOnly },
                                { labelKey: 'Undo', iconNode: <UndoIcon sx={{ fontSize: 22 }} />, onClick: handleUndo, disabled: !!props.readOnly },
                                { labelKey: 'Redo', iconNode: <RedoIcon sx={{ fontSize: 22 }} />, onClick: handleRedo, disabled: !!props.readOnly },
                            ].map((tool, index) => {
                                const isSelectActive = tool.labelKey === 'Select' && isSelectMode;
                                return (
                                    <Tooltip key={index} title={t(tool.labelKey)} placement="bottom" enterTouchDelay={0} arrow>
                                        <Box
                                            onClick={(e) => {
                                                if (tool.disabled) return;
                                                e.stopPropagation(); // Prevent event from bubbling to DialogContent
                                                tool.onClick();
                                            }}
                                            sx={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                p: 1,
                                                backgroundColor: isSelectActive ? 'rgba(25, 118, 210, 0.12)' : 'transparent',
                                                borderRadius: 2,
                                                cursor: tool.disabled ? 'not-allowed' : 'pointer',
                                                boxShadow: isSelectActive ? '0 6px 10px rgba(0, 0, 0, 0.2), 3px 0 6px rgba(0, 0, 0, 0.08), -3px 0 6px rgba(0, 0, 0, 0.08)' : '0 4px 6px rgba(0, 0, 0, 0.15), 2px 0 4px rgba(0, 0, 0, 0.05), -2px 0 4px rgba(0, 0, 0, 0.05)',
                                                transition: 'all 0.2s',
                                                opacity: tool.disabled ? 0.5 : 1,
                                                pointerEvents: tool.disabled ? 'none' : 'auto',
                                                transform: isSelectActive ? 'translateY(-2px)' : undefined,
                                                '&:hover': tool.disabled ? {} : {
                                                    boxShadow: '0 6px 10px rgba(0, 0, 0, 0.2), 3px 0 6px rgba(0, 0, 0, 0.08), -3px 0 6px rgba(0, 0, 0, 0.08)',
                                                    transform: 'translateY(-2px)',
                                                },
                                                width: { xs: 44, md: 50, xl: 115 },
                                                minHeight: { xs: 44, md: 50, xl: 85 },
                                            }}
                                        >
                                            <Box sx={{ height: 28, mb: { xs: 0, xl: 0.5 }, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                {'iconNode' in tool ? tool.iconNode : <ImgElement src={tool.icon} sx={{ height: 22 }} />}
                                            </Box>
                                            <Typography variant="caption" align="center" sx={{ fontWeight: 500, fontSize: '11px', minHeight: '36px', display: { xs: 'none', xl: 'flex' }, alignItems: 'flex-start', justifyContent: 'center' }}>
                                                {t(tool.labelKey)}
                                            </Typography>
                                        </Box>
                                    </Tooltip>
                                );
                            })}

                            {/* Vertical divider */}
                            <Box sx={{
                                width: '2px',
                                backgroundColor: 'rgba(0, 0, 0, 0.12)',
                                alignSelf: 'stretch',
                                mx: 1
                            }} />

                            {/* Last buttons with separator — disabled until rows selected when in select mode */}
                            {[
                                { labelKey: 'Delete', iconPath: `${TOOLBAR_ICON}/delete.svg`, onClick: handleDeleteSelected },
                                { labelKey: 'Move', iconPath: `${TOOLBAR_ICON}/move.svg`, onClick: () => setShowMoveDialog(true) },
                                { labelKey: hideUnhideLabelKey, iconNode: anySelectedHidden ? <VisibilityOffIcon sx={{ fontSize: 22 }} /> : <VisibilityIcon sx={{ fontSize: 22 }} />, onClick: handleHideUnhide },
                                { labelKey: 'Copy', iconPath: `${TOOLBAR_ICON}/duplicate.svg`, onClick: handleDuplicateSelected },
                                { labelKey: 'Fix Values', iconNode: <LockOutlinedIcon sx={{ fontSize: 22 }} />, onClick: handleFixValues },
                            ].map((tool, index) => (
                                <Tooltip key={index} title={t(tool.labelKey)} placement="bottom" enterTouchDelay={0} arrow>
                                    <Box
                                        onClick={(e) => {
                                            if (lastThreeDisabled) return;
                                            e.stopPropagation(); // Prevent event from bubbling to DialogContent
                                            tool.onClick();
                                        }}
                                        sx={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            p: 1,
                                            backgroundColor: 'transparent',
                                            borderRadius: 2,
                                            cursor: lastThreeDisabled ? 'not-allowed' : 'pointer',
                                            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.15), 2px 0 4px rgba(0, 0, 0, 0.05), -2px 0 4px rgba(0, 0, 0, 0.05)',
                                            transition: 'all 0.2s',
                                            opacity: lastThreeDisabled ? 0.5 : 1,
                                            pointerEvents: lastThreeDisabled ? 'none' : 'auto',
                                            '&:hover': lastThreeDisabled ? {} : {
                                                boxShadow: '0 6px 10px rgba(0, 0, 0, 0.2), 3px 0 6px rgba(0, 0, 0, 0.08), -3px 0 6px rgba(0, 0, 0, 0.08)',
                                                transform: 'translateY(-2px)',
                                            },
                                            width: { xs: 44, md: 50, xl: 115 },
                                            minHeight: { xs: 44, md: 50, xl: 85 },
                                        }}
                                    >
                                        <Box sx={{ height: 28, mb: { xs: 0, xl: 0.5 }, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            {'iconPath' in tool && tool.iconPath ? <ImgElement src={tool.iconPath} sx={{ height: 22 }} /> : 'iconNode' in tool ? tool.iconNode : null}
                                        </Box>
                                        <Typography variant="caption" align="center" sx={{ fontWeight: 500, fontSize: '0.65rem', minHeight: '36px', display: { xs: 'none', xl: 'flex' }, alignItems: 'flex-start', justifyContent: 'center' }}>
                                            {t(tool.labelKey)}
                                        </Typography>
                                    </Box>
                                </Tooltip>
                            ))}

                        </Box>
                    </Box>
                )}

                {/* General Info Tab Content - Only the information section */}
                {(props.isOnlyEstInfo ? activeTab === 0 : activeTab === 1) && (
                    <Box sx={{
                        mb: 2,
                        pt: 0,
                        px: 2,
                        pb: 1,
                        backgroundColor: '#F5F9F9',
                        border: '1px solid #00ABBE',
                        borderTop: 0,
                        borderRadius: '0 4px 4px 4px',
                        height: 130,
                        overflow: 'visible',
                    }}>
                        <EstimateInfoAccordionContent estimateId={props.estimateId} onDataUpdated={handleDataUpdated} />
                    </Box>
                )}

                {/* Export Tab Content */}
                {!props.isOnlyEstInfo && activeTab === 2 && (
                    <Box sx={{
                        mb: 2,
                        p: 1.5,
                        backgroundColor: '#F5F9F9',
                        border: '1px solid #00ABBE',
                        borderTop: 0,
                        borderRadius: '0 4px 4px 4px',
                        overflow: 'visible',
                    }}>
                        <Box sx={{
                            display: 'flex',
                            gap: { xs: 1.5, md: 2, lg: 2.5 },
                            justifyContent: 'center',
                            alignItems: 'center',
                            height: '100%',
                            flexWrap: 'nowrap'
                        }}>
                            {[
                                { category: 'Estimation', format: 'HTML',  icon: `${TOOLBAR_ICON}/html.svg`,  onClick: () => handleDownloadEstimation('html') },
                                { category: 'Estimation', format: 'Word',  icon: `${TOOLBAR_ICON}/word.svg`,  onClick: () => handleDownloadEstimation('word') },
                                { category: 'Estimation', format: 'PDF',   icon: `${TOOLBAR_ICON}/pdf.svg`,   onClick: () => handleDownloadEstimation('pdf') },
                                { category: 'Estimation', format: 'Excel', icon: `${TOOLBAR_ICON}/excel.svg`, onClick: () => handleDownloadEstimation('excel') },
                            ].map((item, index) => (
                                <Box
                                    key={index}
                                    onClick={item.onClick}
                                    sx={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        p: 1,
                                        backgroundColor: 'transparent',
                                        borderRadius: 2,
                                        cursor: 'pointer',
                                        width: { xs: 85, md: 100, lg: 115 },
                                        minHeight: { xs: 65, md: 75, lg: 85 },
                                        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.15), 2px 0 4px rgba(0, 0, 0, 0.05), -2px 0 4px rgba(0, 0, 0, 0.05)',
                                        transition: 'all 0.2s',
                                        '&:hover': {
                                            boxShadow: '0 6px 10px rgba(0, 0, 0, 0.2), 3px 0 6px rgba(0, 0, 0, 0.08), -3px 0 6px rgba(0, 0, 0, 0.08)',
                                            transform: 'translateY(-2px)',
                                        },
                                    }}
                                >
                                    <Box sx={{ mb: 0.25, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <ImgElement src={item.icon} sx={{ height: 22 }} />
                                    </Box>
                                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
                                        <Typography variant="caption" align="center" sx={{ fontWeight: 500, fontSize: '0.65rem', lineHeight: 1.2 }}>
                                            {t(item.category)}
                                        </Typography>
                                        <Typography variant="caption" align="center" sx={{ fontWeight: 500, fontSize: '0.65rem', lineHeight: 1.2 }}>
                                            {t(item.format)}
                                        </Typography>
                                    </Box>
                                </Box>
                            ))}

                            {/* Vertical Divider */}
                            <Box sx={{
                                width: '2px',
                                backgroundColor: 'rgba(0, 0, 0, 0.12)',
                                alignSelf: 'stretch',
                                mx: 1
                            }} />

                            {[
                                { category: 'BoQ', format: 'HTML', icon: `${TOOLBAR_ICON}/html.svg`, onClick: () => handleDownloadBoQ('html') },
                                { category: 'BoQ', format: 'Word', icon: `${TOOLBAR_ICON}/word.svg`, onClick: () => handleDownloadBoQ('word') },
                                { category: 'BoQ', format: 'PDF', icon: `${TOOLBAR_ICON}/pdf.svg`, onClick: () => handleDownloadBoQ('pdf') },
                            ].map((item, index) => (
                                <Box
                                    key={index}
                                    onClick={item.onClick}
                                    sx={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        p: 1,
                                        backgroundColor: 'transparent',
                                        borderRadius: 2,
                                        cursor: 'pointer',
                                        width: { xs: 85, md: 100, lg: 115 },
                                        minHeight: { xs: 65, md: 75, lg: 85 },
                                        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.15), 2px 0 4px rgba(0, 0, 0, 0.05), -2px 0 4px rgba(0, 0, 0, 0.05)',
                                        transition: 'all 0.2s',
                                        '&:hover': {
                                            boxShadow: '0 6px 10px rgba(0, 0, 0, 0.2), 3px 0 6px rgba(0, 0, 0, 0.08), -3px 0 6px rgba(0, 0, 0, 0.08)',
                                            transform: 'translateY(-2px)',
                                        },
                                    }}
                                >
                                    <Box sx={{ mb: 0.25, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <ImgElement src={item.icon} sx={{ height: 22 }} />
                                    </Box>
                                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
                                        <Typography variant="caption" align="center" sx={{ fontWeight: 500, fontSize: '0.65rem', lineHeight: 1.2 }}>
                                            {t(item.category)}
                                        </Typography>
                                        <Typography variant="caption" align="center" sx={{ fontWeight: 500, fontSize: '0.65rem', lineHeight: 1.2 }}>
                                            {t(item.format)}
                                        </Typography>
                                    </Box>
                                </Box>
                            ))}

                            {/* Vertical Divider */}
                            <Box sx={{ width: '2px', backgroundColor: 'rgba(0, 0, 0, 0.12)', alignSelf: 'stretch', mx: 1 }} />

                            {/* CSV cards */}
                            {[
                                { label: 'Export', sublabel: 'CSV', icon: <DownloadIcon sx={{ fontSize: 22, color: '#00ABBE' }} />, onClick: handleCsvExport },
                                { label: 'Import', sublabel: 'CSV', icon: csvImporting ? <CircularProgress size={22} /> : <UploadIcon sx={{ fontSize: 22, color: '#00ABBE' }} />, onClick: () => csvImportInputRef.current?.click() },
                            ].map((item) => (
                                <Box
                                    key={item.label}
                                    onClick={item.onClick}
                                    sx={{
                                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                                        p: 1, backgroundColor: 'transparent', borderRadius: 2, cursor: 'pointer',
                                        width: { xs: 85, md: 100, lg: 115 }, minHeight: { xs: 65, md: 75, lg: 85 },
                                        boxShadow: '0 4px 6px rgba(0,0,0,0.15), 2px 0 4px rgba(0,0,0,0.05), -2px 0 4px rgba(0,0,0,0.05)',
                                        transition: 'all 0.2s',
                                        '&:hover': { boxShadow: '0 6px 10px rgba(0,0,0,0.2)', transform: 'translateY(-2px)' },
                                    }}
                                >
                                    <Box sx={{ mb: 0.25, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{item.icon}</Box>
                                    <Typography variant="caption" align="center" sx={{ fontWeight: 500, fontSize: '0.65rem', lineHeight: 1.2 }}>{item.label}</Typography>
                                    <Typography variant="caption" align="center" sx={{ fontWeight: 500, fontSize: '0.65rem', lineHeight: 1.2 }}>{item.sublabel}</Typography>
                                </Box>
                            ))}
                        </Box>
                        {csvImportMsg && (
                            <Typography variant="caption" sx={{ display: 'block', mt: 0.5, textAlign: 'center', color: csvImportMsg.includes('failed') ? 'error.main' : 'success.main', fontSize: '0.7rem' }}>
                                {csvImportMsg}
                            </Typography>
                        )}

                        <input ref={csvImportInputRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleCsvImportChange} />
                    </Box>
                )}
                {/* Analysis Tab Content */}
                {!props.isOnlyEstInfo && activeTab === 3 && (
                    <Box sx={{
                        mb: 2,
                        p: 1.5,
                        backgroundColor: '#F5F9F9',
                        border: '1px solid #00ABBE',
                        borderTop: 0,
                        borderRadius: '0 4px 4px 4px',
                        height: 130,
                    }}>
                        <Box sx={{ display: 'flex', gap: { xs: 1.5, md: 2, lg: 2.5 }, justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                            {[
                                { label: 'Structural',    icon: <AccountTreeIcon         sx={{ fontSize: 28 }} />, color: '#00ABBE', bg: 'rgba(0,171,190,0.1)',  onClick: () => window.open(`/analysis/structural?autoEstimateId=${props.estimateId}&autoEstimateName=${encodeURIComponent(props.estimateTitle)}`, '_blank') },
                                { label: 'Comparative',   icon: <CompareArrowsIcon       sx={{ fontSize: 28 }} />, color: '#7B61FF', bg: 'rgba(123,97,255,0.1)', onClick: () => setComparativeModalOpen(true) },
                                { label: 'Chronological', icon: <TimelineIcon            sx={{ fontSize: 28 }} />, color: '#FF7043', bg: 'rgba(255,112,67,0.1)', onClick: () => setChronologicalDialogOpen(true) },
                                { label: 'Rentayin',      icon: <ReceiptLongOutlinedIcon sx={{ fontSize: 28 }} />, color: '#26A69A', bg: 'rgba(38,166,154,0.1)', onClick: () => window.open(`/analysis/rentayin?autoEstimateId=${props.estimateId}&autoEstimateName=${encodeURIComponent(props.estimateTitle)}`, '_blank') },
                            ].map((item) => (
                                <Box key={item.label} onClick={item.onClick} sx={{
                                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                                    p: 1, backgroundColor: 'transparent', borderRadius: 2, cursor: 'pointer',
                                    width: { xs: 85, md: 100, lg: 115 }, minHeight: { xs: 65, md: 75, lg: 85 },
                                    boxShadow: '0 4px 6px rgba(0,0,0,0.15), 2px 0 4px rgba(0,0,0,0.05), -2px 0 4px rgba(0,0,0,0.05)',
                                    transition: 'all 0.2s',
                                    '&:hover': { boxShadow: '0 6px 10px rgba(0,0,0,0.2)', transform: 'translateY(-2px)' },
                                }}>
                                    <Box sx={{
                                        height: 44, width: 44, borderRadius: '50%', mb: 0.75,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                        backgroundColor: item.bg, color: item.color,
                                    }}>{item.icon}</Box>
                                    <Typography variant="caption" align="center" sx={{ fontWeight: 500, fontSize: '0.65rem', lineHeight: 1.2 }}>
                                        {t(item.label)}
                                    </Typography>
                                </Box>
                            ))}
                        </Box>
                    </Box>
                )}
                </Collapse>

                {/* Tables and accordions - Always visible regardless of active tab */}
                <EstimateThreeLevelNestedAccordion ref={accordionRef} isOnlyEstInfo={props.isOnlyEstInfo || props.readOnly} estimateId={props.estimateId} onDataUpdated={handleDataUpdated} selectMode={isSelectMode} onSelectionChange={setSelectedLaborIds} />

                {session?.user && !permissionsSet?.has?.('EST_CRT_BY_BNK') && <EstimateOtherExpensesAccordion estimateId={props.estimateId} />}
            </DialogContent>

            {/* Works List Dialog */}
            {showWorksListDialog && (
                <EstimateWorksListDialog
                    estimateId={props.estimateId}
                    onClose={() => {
                        setShowWorksListDialog(false);
                        accordionRef.current?.refreshEverything(false);
                    }}
                    onSave={handleWorksListSave}
                />
            )}
            {showMaterialsListDialog && (
                <EstimateMaterialsListDialog
                    estimateId={props.estimateId}
                    onClose={() => {
                        setShowMaterialsListDialog(false);
                        accordionRef.current?.refreshEverything(false);
                    }}
                    onSave={handleMaterialsListSave}
                />
            )}
            <EstimateMoveWorksDialog
                open={showMoveDialog}
                estimateId={props.estimateId}
                selectedLaborIds={selectedLaborIds}
                onClose={() => setShowMoveDialog(false)}
                onConfirm={() => {
                    dataUpdatedRef.current = true;
                    accordionRef.current?.refreshEverything(false);
                }}
            />
            {showFavoritesDialog && (
                <EstimateAddToFavoritesDialog
                    selectedLaborIds={selectedLaborIds}
                    onClose={() => setShowFavoritesDialog(false)}
                    onConfirm={() => {
                        setShowFavoritesDialog(false);
                        // Optionally clear selection after adding to favorites
                        setSelectedLaborIds([]);
                    }}
                />
            )}
            {showImportFromFavoritesDialog && (
                <EstimateImportFromFavoritesDialog
                    estimateId={props.estimateId}
                    onClose={() => setShowImportFromFavoritesDialog(false)}
                    onConfirm={() => {
                        setShowImportFromFavoritesDialog(false);
                        dataUpdatedRef.current = true;
                        accordionRef.current?.refreshEverything(true);
                    }}
                />
            )}
            {/* Update Data modal */}
            {updateDataModalOpen && (
                <Dialog open onClose={() => setUpdateDataModalOpen(false)} maxWidth="xs" fullWidth>
                    <DialogTitle sx={{ pb: 0.5 }}>{t('Update Data')}</DialogTitle>
                    <DialogContent sx={{ pt: 1.5 }}>
                        <Box
                            onClick={() => { setUpdateDataModalOpen(false); accordionRef.current?.importMyPrices(); }}
                            sx={{ mb: 1.5, p: 1.5, borderRadius: 1, cursor: 'pointer', border: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, '&:hover': { bgcolor: 'action.hover' } }}
                        >
                            <AccountCircleOutlinedIcon sx={{ color: 'primary.main', fontSize: 22 }} />
                            <Typography variant="body2" fontWeight={600}>{t('Update My Data')}</Typography>
                        </Box>
                        <Box
                            onClick={() => { setUpdateDataModalOpen(false); handleUpdate(); }}
                            sx={{ mb: 1.5, p: 1.5, borderRadius: 1, cursor: 'pointer', border: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, '&:hover': { bgcolor: 'action.hover' } }}
                        >
                            <ShowChartIcon sx={{ color: 'success.main', fontSize: 22 }} />
                            <Typography variant="body2" fontWeight={600}>{t('Update Market Values')}</Typography>
                        </Box>
                        <Box
                            onClick={() => {
                                setUpdateDataModalOpen(false);
                                Api.requestSession({
                                    command: 'estimate/load_fixed_values',
                                    args: { estimateId: props.estimateId },
                                }).then(() => {
                                    dataUpdatedRef.current = true;
                                    accordionRef.current?.refreshEverything(false);
                                });
                            }}
                            sx={{ p: 1.5, borderRadius: 1, cursor: 'pointer', border: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, '&:hover': { bgcolor: 'action.hover' } }}
                        >
                            <LockOutlinedIcon sx={{ color: 'warning.main', fontSize: 22 }} />
                            <Typography variant="body2" fontWeight={600}>{t('Load Fixed Data')}</Typography>
                        </Box>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={() => setUpdateDataModalOpen(false)}>{t('Cancel')}</Button>
                    </DialogActions>
                </Dialog>
            )}
            {/* Chronological date range dialog */}
            <ChronologicalDateRangeDialog
                open={chronologicalDialogOpen}
                itemName={t('Chronological Analytics')}
                onClose={() => setChronologicalDialogOpen(false)}
                onPrevious={() => setChronologicalDialogOpen(false)}
                onDone={(fromDate, toDate) => {
                    setChronologicalDialogOpen(false);
                    const params = new URLSearchParams({
                        autoEstimateId: props.estimateId,
                        autoEstimateName: props.estimateTitle,
                        autoSourceType: 'list_of_estimates',
                        autoFromDate: fromDate,
                        autoToDate: toDate,
                    });
                    window.open(`/analysis/chronological?${params.toString()}`, '_blank');
                }}
            />

            {/* By Submitted Estimations dialog */}
            <SelectSharedEstimationDialog
                open={sharedEstimationDialogOpen}
                onClose={() => setSharedEstimationDialogOpen(false)}
                onConfirm={(selection: SharedEstimationSelection) => {
                    setSharedEstimationDialogOpen(false);
                    const params = new URLSearchParams({
                        type: 'submitted',
                        originalEstimateId: selection.originalEstimateId,
                        estimate: JSON.stringify(selection.estimate),
                        companies: JSON.stringify(selection.companies),
                    });
                    window.open(`/analysis/comparative?${params.toString()}`, '_blank');
                }}
            />

            {/* By Base Proposals dialog */}
            <SelectCompanyDialog
                open={companyDialogOpen}
                onClose={() => setCompanyDialogOpen(false)}
                onConfirm={(companies: CompanyOption[]) => {
                    setCompanyDialogOpen(false);
                    const params = new URLSearchParams({
                        type: 'base_proposals',
                        estimateId: props.estimateId,
                        companies: JSON.stringify(companies),
                    });
                    window.open(`/analysis/comparative?${params.toString()}`, '_blank');
                }}
            />

            {/* Export Config Modal */}
            <Dialog open={exportConfigOpen} onClose={() => setExportConfigOpen(false)} maxWidth='xs' fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
                <DialogTitle sx={{ pb: 0.5, pt: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography variant='h6' fontWeight={700} sx={{ fontSize: '1rem' }}>
                        {t('Export as')} {exportConfigFormat.toUpperCase()}
                    </Typography>
                    <IconButton onClick={() => setExportConfigOpen(false)} size='small' sx={{ color: 'grey.400' }}>
                        <CloseIcon fontSize='small' />
                    </IconButton>
                </DialogTitle>
                <DialogContent sx={{ pt: 1.5, pb: 1, display: 'flex', flexDirection: 'column', gap: 0 }}>
                    {/* Setting: Group rows (estimation only) */}
                    {exportConfigTarget !== 'boq' && (
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1 }}>
                            <Box>
                                <Typography variant='body2' fontWeight={500}>{t('Expand group rows')}</Typography>
                                <Typography variant='caption' color='text.secondary'>
                                    {exportGroupMode === 'open' ? t('Groups shown with individual rows') : t('Groups shown collapsed with total')}
                                </Typography>
                            </Box>
                            <Switch
                                checked={exportGroupMode === 'open'}
                                onChange={(e) => setExportGroupMode(e.target.checked ? 'open' : 'closed')}
                                sx={{
                                    '& .MuiSwitch-switchBase.Mui-checked': { color: '#00A390' },
                                    '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { backgroundColor: '#00A390' },
                                }}
                            />
                        </Box>
                    )}

                    {exportConfigTarget === 'boq' && boqExpenses.length > 0 && (
                        <>
                        <Typography variant='caption' fontWeight={600} color='text.secondary' sx={{ textTransform: 'uppercase', letterSpacing: 0.6, mb: 0.5, display: 'block' }}>
                            {t('Other costs')}
                        </Typography>
                        {boqExpenses.map((exp, idx) => {
                            const included = selectedCostNames.includes(exp.name);
                            return (
                                <Box key={exp.name} sx={{
                                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                    py: 0.75,
                                    borderBottom: idx < boqExpenses.length - 1 ? '1px solid #f0f2f4' : 'none',
                                }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <Typography variant='body2' sx={{ fontWeight: included ? 500 : 400, color: included ? '#00A390' : 'text.primary' }}>
                                            {t(exp.name)}
                                        </Typography>
                                        <Typography variant='caption' sx={{ color: '#bbb' }}>
                                            {exp.value}%
                                        </Typography>
                                    </Box>
                                    <Switch
                                        size='small'
                                        checked={included}
                                        onChange={(e) => setSelectedCostNames(prev =>
                                            e.target.checked ? [...prev, exp.name] : prev.filter(n => n !== exp.name)
                                        )}
                                        sx={{
                                            '& .MuiSwitch-switchBase.Mui-checked': { color: '#00A390' },
                                            '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { backgroundColor: '#00A390' },
                                        }}
                                    />
                                </Box>
                            );
                        })}
                        </>
                    )}
                </DialogContent>
                <DialogActions sx={{ px: 2, pb: 2, pt: 1 }}>
                    <Button onClick={() => setExportConfigOpen(false)} size='small' sx={{ color: 'text.secondary' }}>{t('Cancel')}</Button>
                    <Button
                        variant='contained'
                        size='small'
                        onClick={handleExportConfirm}
                        sx={{ backgroundColor: '#00A390', '&:hover': { backgroundColor: '#008f7e' } }}
                    >
                        {t('Export')}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Comparative Analysis Modal */}
            <Dialog open={comparativeModalOpen} onClose={() => setComparativeModalOpen(false)} maxWidth='xs' fullWidth>
                <DialogTitle sx={{ pb: 1 }}>
                    {t('Comparative Analytics')}
                    <IconButton onClick={() => setComparativeModalOpen(false)} sx={{ position: 'absolute', right: 8, top: 8, color: 'grey.500' }}>
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Box component='svg' width={0} height={0} sx={{ position: 'absolute' }}>
                        <defs>
                            <linearGradient id='comparativeGradientGreen2' x1='0%' y1='0%' x2='100%' y2='100%'>
                                <stop offset='0%' stopColor='#2ECC71' />
                                <stop offset='100%' stopColor='#1CA461' />
                            </linearGradient>
                            <linearGradient id='comparativeGradientBlue2' x1='0%' y1='0%' x2='100%' y2='100%'>
                                <stop offset='0%' stopColor='#29B6F6' />
                                <stop offset='100%' stopColor='#0288D1' />
                            </linearGradient>
                            <linearGradient id='comparativeGradientTeal2' x1='0%' y1='0%' x2='100%' y2='100%'>
                                <stop offset='0%' stopColor='#1CA461' />
                                <stop offset='100%' stopColor='#00ABBE' />
                            </linearGradient>
                        </defs>
                    </Box>
                    <Stack direction='row' spacing={3} flexWrap='wrap' useFlexGap justifyContent='center' sx={{ py: 2 }}>
                        {[
                            {
                                key: 'By Market Value',
                                gradientId: 'comparativeGradientGreen2',
                                onClick: () => {
                                    setComparativeModalOpen(false);
                                    window.open(`/analysis/comparative?autoEstimateId=${props.estimateId}&autoEstimateName=${encodeURIComponent(props.estimateTitle)}&autoType=market`, '_blank');
                                },
                            },
                            {
                                key: 'By Base Proposals',
                                gradientId: 'comparativeGradientTeal2',
                                onClick: () => {
                                    setComparativeModalOpen(false);
                                    setCompanyDialogOpen(true);
                                },
                            },
                        ].map((card) => (
                            <Box
                                key={card.key}
                                role='button'
                                tabIndex={0}
                                onClick={card.onClick}
                                sx={{
                                    position: 'relative',
                                    width: 160,
                                    minHeight: 150,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 1.5,
                                    px: 2,
                                    py: 3,
                                    cursor: 'pointer',
                                    borderRadius: 3,
                                    background: 'rgba(255,255,255,0.55)',
                                    backdropFilter: 'blur(12px)',
                                    border: '1px solid rgba(255,255,255,0.4)',
                                    boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
                                    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                                    '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 12px 36px rgba(0,0,0,0.12)' },
                                }}
                            >
                                <AddIcon sx={{ position: 'absolute', top: 12, left: 12, fontSize: 20, color: 'text.primary' }} />
                                <ExtensionIcon sx={{ fontSize: 56, fill: `url(#${card.gradientId})` }} />
                                <Typography variant='body2' align='center' sx={{ fontWeight: 600, color: 'text.primary' }}>
                                    {t(card.key)}
                                </Typography>
                            </Box>
                        ))}
                    </Stack>
                </DialogContent>
            </Dialog>
        </Dialog>

        {/* Adjust Prices dialog */}
        <Dialog open={adjustOpen} onClose={() => { setAdjustOpen(false); setAdjustPct(''); }} maxWidth='sm' fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
            <DialogTitle sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1, pt: 3, pb: 1 }}>
                <PercentIcon sx={{ color: '#00ABBE', fontSize: 24 }} />
                {t('Adjust Prices')}
            </DialogTitle>
            <DialogContent sx={{ pt: 1.5, pb: 1 }}>
                <TextField
                    label={t('Percentage')}
                    type='number'
                    value={adjustPct}
                    onChange={e => setAdjustPct(e.target.value)}
                    fullWidth
                    sx={{
                        mb: (() => { const v = parseFloat(adjustPct); return (!adjustPct || isNaN(v) || v === 0) ? 3 : 1; })(),
                        '& .MuiOutlinedInput-root': { fontSize: '1.15rem' },
                        '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: '#00ABBE' },
                        '& .MuiInputLabel-root.Mui-focused': { color: '#00ABBE' },
                    }}
                    InputProps={{ endAdornment: <InputAdornment position='end' sx={{ fontSize: '1.1rem' }}>%</InputAdornment> }}
                    inputProps={{ step: 0.1 }}
                    autoFocus
                    onKeyDown={e => { if (e.key === 'Enter') handleAdjustApply(); }}
                />
                {(() => {
                    const v = parseFloat(adjustPct);
                    if (!adjustPct || isNaN(v) || v === 0) return null;
                    const isIncrease = v > 0;
                    return (
                        <Typography variant='body2' sx={{ mb: 2.5, fontWeight: 600, color: isIncrease ? '#2e7d32' : '#c62828' }}>
                            {isIncrease ? `+${v}% increase` : `${v}% decrease`}
                        </Typography>
                    );
                })()}
                <Typography variant='caption' color='text.secondary' sx={{ display: 'block', mb: 1.5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.6 }}>{t('Apply to')}</Typography>
                <Box sx={{ display: 'flex', gap: 1.5 }}>
                    {(['labor', 'materials', 'both'] as const).map(s => (
                        <Box
                            key={s}
                            onClick={() => setAdjustScope(s)}
                            sx={{
                                flex: 1, py: 1.2, borderRadius: '20px', textAlign: 'center', cursor: 'pointer',
                                border: '1.5px solid',
                                borderColor: adjustScope === s ? '#00ABBE' : 'divider',
                                backgroundColor: adjustScope === s ? '#00ABBE' : 'transparent',
                                color: adjustScope === s ? '#fff' : 'text.secondary',
                                fontWeight: 600, fontSize: '0.85rem',
                                transition: 'all 0.15s',
                                '&:hover': { borderColor: '#00ABBE', color: adjustScope === s ? '#fff' : '#00ABBE' },
                            }}
                        >
                            {t(s === 'labor' ? 'Labor' : s === 'materials' ? 'Materials' : 'Both')}
                        </Box>
                    ))}
                </Box>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 3, pt: 2, gap: 1 }}>
                <Button onClick={() => { setAdjustOpen(false); setAdjustPct(''); }} sx={{ color: 'text.secondary', borderRadius: '20px', px: 2.5 }}>{t('Cancel')}</Button>
                <Button
                    onClick={handleAdjustApply}
                    variant='contained'
                    disabled={adjusting || !adjustPct || parseFloat(adjustPct) === 0 || isNaN(parseFloat(adjustPct))}
                    sx={{ minWidth: 100, borderRadius: '20px', backgroundColor: '#00ABBE', '&:hover': { backgroundColor: '#008fa0' }, px: 3.5 }}
                >
                    {adjusting ? <CircularProgress size={18} color='inherit' /> : t('Apply')}
                </Button>
            </DialogActions>
        </Dialog>
        </>
    );
}
