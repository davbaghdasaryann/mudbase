'use client';

import React, {useCallback, useEffect, useRef, useState} from 'react';

import {useTranslation} from 'react-i18next';

import {Box, Button, Dialog, DialogActions, DialogContent, IconButton, Toolbar, Tooltip, Typography} from '@mui/material';

import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import DateRangeOutlinedIcon from '@mui/icons-material/DateRangeOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import RequestQuoteOutlinedIcon from '@mui/icons-material/RequestQuoteOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DoDisturbAltOutlinedIcon from '@mui/icons-material/DoDisturbAltOutlined';

import * as Api from 'api';
import * as EstimatesApi from '@/api/estimate';

import {EstimatesDisplayData} from '../../data/estimates_display_data';
import EstimatePageDialog from './EstimateDialog';
import CreateEstimateDialog from './CreateEstimateDialog';
import EstimateShareToAccountSelectionDialog from '../../components/estimates_shares/EstimateShareToAccount';
import SearchComponent from '@/components/SearchComponent';
import SpacerComponent from '@/components/SpacerComponent';
import {mainPrimaryColor} from '@/theme';
import ImgElement from '@/tsui/DomElements/ImgElement';
import {PageButton} from '../../tsui/Buttons/PageButton';
import {usePermissions} from '@/api/auth';
import {useMyPackage} from '@/hooks/useMyPackage';
import {useTrialExpired} from '@/hooks/useTrialExpired';

import EstimateOnlyForViewDialog from './EstimateOnlyForViewDialog';
import {confirmDialog} from '../../components/ConfirmationDialog';
import {formatCurrency} from '@/lib/format_currency';
import {formatDate} from '@/lib/format_date';
import ProgressIndicator from '@/tsui/ProgressIndicator';

export default function AccountEstimatesTab() {
    const {session, permissionsSet} = usePermissions();
    const myPkg = useMyPackage();
    const trialExpired = useTrialExpired();

    const permCreate = permissionsSet?.has?.('EST_CRT');
    const permEdit = permissionsSet?.has?.('EST_EDT');

    const [limitDialogOpen, setLimitDialogOpen] = useState(false);

    const [t] = useTranslation();

    const mounted = useRef(false);
    const [dataRequested, setDataRequested] = useState(false);
    const [progIndic, setProgIndic] = useState(false);
    const [bigProgIndic, setBigProgIndic] = useState(false);

    const [openCreateEstimateDialog, setOpenCreateEstimateDialog] = useState(false);

    const [searchVal, setSearchVal] = useState('');
    const [estimates, setEstimates] = useState<EstimatesDisplayData[] | null>(null);

    const [estimateId, setEstimateId] = useState<string | null>(null);
    const [estimateIdForShare, setEstimateIdForShare] = useState<string | null>(null);

    const [estimateTitle, setEstimateTitle] = useState<string | null>(null);
    const [estimateTotalCost, setEstimateTotalCost] = useState<number | null>(null);

    useEffect(() => {
        mounted.current = true;

        if (!dataRequested) {
            setDataRequested(true);
            setProgIndic(true);

            Api.requestSession<EstimatesApi.ApiEstimate[]>({
                command: `estimates/fetch`,
                args: {searchVal: searchVal === '' ? 'empty' : searchVal},
            }).then((estimatesResData) => {
                if (mounted.current) {
                    // console.log('estimatesResData', estimatesResData);
                    // console.log('labor categories: ', d)
                    let estimatesData: EstimatesDisplayData[] = [];

                    for (let estimate of estimatesResData) {
                        estimatesData.push(new EstimatesDisplayData(estimate));
                    }
                    // console.log('laborOffersData', estimatesData);

                    setEstimates(estimatesData);

                    // GD.pubsub_.dispatch('estimateDataChange');
                }

                setProgIndic(false);
            });
        }

        return () => {
            mounted.current = false;
        };
    }, [dataRequested]);

    const onSearch = useCallback((value: string) => {
        setSearchVal(value);
        setDataRequested(false);
    }, []);

    const onDuplicate = useCallback((estimateId: string) => {
        if (!estimateId) return;

        confirmDialog(t('Are you sure you want to duplicate this estimate?'), undefined, { noTitle: true, confirmColor: '#DC3741' }).then((result) => {
            if (result.isConfirmed) {
                setProgIndic(true);
                setBigProgIndic(true);

                Api.requestSession<any>({
                    command: 'estimate/duplicate',
                    args: {
                        estimateId: estimateId,
                    },
                })
                    .then((duplicatedEst) => {
                        // console.log(duplicatedEst);
                    })
                    .finally(() => {
                        setDataRequested(false);
                        setProgIndic(false);
                        setBigProgIndic(false);
                    });
            }
        });
    }, []);

    const onArchive = useCallback((estimateId: string) => {
        if (!estimateId) return;

        confirmDialog(t('Are you sure you want to archive this estimate?')).then((result) => {
            if (result.isConfirmed) {
                setProgIndic(true);
                setBigProgIndic(true);

                Api.requestSession<any>({
                    command: 'estimate/archive',
                    args: {
                        estimateId: estimateId,
                    },
                })
                    .then((archivedEst) => {
                        // console.log(archivedEst);
                    })
                    .finally(() => {
                        setDataRequested(false);
                        setProgIndic(false);
                        setBigProgIndic(false);
                    });
            }
        });
    }, []);

    const onRemove = useCallback((estimateId: string) => {
        if (!estimateId) return;

        confirmDialog(t('Are you sure?')).then((result) => {
            if (result.isConfirmed) {
                setProgIndic(true);
                setBigProgIndic(true);

                Api.requestSession<any>({
                    command: 'estimate/delete',
                    args: {
                        estimateId: estimateId,
                    },
                })
                    .then((deletedEst) => {
                        // console.log(removedMaterial);
                        // props.onConfirm();
                    })
                    .finally(() => {
                        setDataRequested(false);
                        setProgIndic(false);
                        setBigProgIndic(false);
                    });
            }
        });
    }, []);

    return (
        <>
            <Toolbar disableGutters sx={{ backgroundColor: 'inherit', minHeight: 'auto !important', py: 1, mt: 2, mb: 1 }}>
                <SearchComponent onSearch={onSearch} />
                <SpacerComponent />

                {permCreate && <PageButton variant='outlined' label='Create Estimate' size='large' disabled={trialExpired === true} onClick={async () => {
                    try {
                        const result = await Api.requestSession<{limited: boolean}>({ command: 'estimates/check_limit' });
                        if (result.limited) {
                            setLimitDialogOpen(true);
                            return;
                        }
                    } catch {}
                    setOpenCreateEstimateDialog(true);
                }} sx={{ borderRadius: '25px', height: '40px', borderColor: mainPrimaryColor, color: mainPrimaryColor, opacity: trialExpired === true ? 0.4 : 1, '&:hover': { backgroundColor: trialExpired === true ? 'transparent' : mainPrimaryColor, color: trialExpired === true ? mainPrimaryColor : '#fff', borderColor: mainPrimaryColor } }} />}
            </Toolbar>

            <Box sx={{ flex: 1, overflow: 'auto' }}>
                {estimates && estimates.length === 0 && !progIndic && (
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 10, gap: 2 }}>
                        <DescriptionOutlinedIcon sx={{ fontSize: 72, color: mainPrimaryColor, opacity: 0.2 }} />
                        <Typography variant='h6' color='text.secondary' sx={{ fontWeight: 400 }}>{t('No Estimates created yet')}</Typography>
                    </Box>
                )}
                {estimates && estimates.length > 0 && (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        {estimates.map(est => (
                            <Box
                                key={est._id}
                                onClick={() => { setEstimateId(est._id); setEstimateTitle(est.name); setEstimateTotalCost(est.totalCost); }}
                                sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2.5, py: 1.8, borderRadius: 2, border: '1px solid #e0f5f7', backgroundColor: '#fafeff', cursor: 'pointer', transition: 'box-shadow 0.15s, border-color 0.15s', '&:hover': { boxShadow: '0 2px 12px rgba(0,171,190,0.12)', borderColor: mainPrimaryColor } }}
                            >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1, minWidth: 0 }}>
                                    <DescriptionOutlinedIcon sx={{ color: mainPrimaryColor, opacity: 0.7, fontSize: 22, flexShrink: 0 }} />
                                    <Box sx={{ minWidth: 0 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                            <Typography sx={{ fontWeight: 600, fontSize: '0.95rem', color: '#222', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{est.name}</Typography>
                                            {est.inCosting && (
                                                <Tooltip title={t('In Costing')} placement='top' arrow>
                                                    <RequestQuoteOutlinedIcon sx={{ fontSize: 16, color: '#FF9D00', flexShrink: 0, cursor: 'default' }} />
                                                </Tooltip>
                                            )}
                                            {est.inPerformance && (
                                                <Tooltip title={t('In Performance')} placement='top' arrow>
                                                    <AssessmentOutlinedIcon sx={{ fontSize: 16, color: '#7B1FA2', flexShrink: 0, cursor: 'default' }} />
                                                </Tooltip>
                                            )}
                                            {est.inSchedule && (
                                                <Tooltip title={t('In Schedule')} placement='top' arrow>
                                                    <DateRangeOutlinedIcon sx={{ fontSize: 16, color: '#2E7D32', flexShrink: 0, cursor: 'default' }} />
                                                </Tooltip>
                                            )}
                                            {est.isShared && (
                                                <Tooltip title={t('Shared Estimate')} placement='top' arrow>
                                                    <PeopleAltOutlinedIcon sx={{ fontSize: 16, color: '#1565C0', flexShrink: 0, cursor: 'default' }} />
                                                </Tooltip>
                                            )}
                                        </Box>
                                        <Typography variant='caption' color='text.secondary'>#{est.estimateNumber} · {est.createdAt ? formatDate(est.createdAt) : '—'}</Typography>
                                    </Box>
                                </Box>
                                <Typography sx={{ fontSize: '0.9rem', fontWeight: 600, color: mainPrimaryColor, mx: 3, flexShrink: 0 }}>
                                    {formatCurrency(est.totalCostWithOtherExpenses)}
                                </Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
                                    {permEdit && (
                                        <Tooltip title={myPkg && !myPkg.duplicateEstimation ? 'Ապաակտիվ' : ''} placement='top'>
                                            <span>
                                                <IconButton size='small' disabled={!!(myPkg && !myPkg.duplicateEstimation) || trialExpired === true} onClick={() => onDuplicate(est._id)} sx={{ '& img': { filter: 'grayscale(1) opacity(0.4)', transition: 'filter 0.15s' }, '&:hover img': { filter: myPkg && !myPkg.duplicateEstimation ? 'grayscale(1) opacity(0.4)' : 'none' } }}>
                                                    <ImgElement src='/images/icons/toolbar/duplicate.svg' sx={{ height: 20 }} />
                                                </IconButton>
                                            </span>
                                        </Tooltip>
                                    )}
                                    {permissionsSet?.has('EST_SHR') && (
                                        <Tooltip title={myPkg && !myPkg.shareEstimations ? 'Ապաակտիվ' : ''} placement='top'>
                                            <span>
                                                <IconButton size='small' disabled={!!(myPkg && !myPkg.shareEstimations) || trialExpired === true} onClick={() => { setEstimateTitle(est.name); setEstimateIdForShare(est._id); setEstimateTotalCost(est.totalCost); }} sx={{ '& img': { filter: 'grayscale(1) opacity(0.4)', transition: 'filter 0.15s' }, '&:hover img': { filter: myPkg && !myPkg.shareEstimations ? 'grayscale(1) opacity(0.4)' : 'none' } }}>
                                                    <ImgElement src='/images/icons/toolbar/share.svg' sx={{ height: 20 }} />
                                                </IconButton>
                                            </span>
                                        </Tooltip>
                                    )}
                                    {permEdit ? (
                                        <IconButton size='small' disabled={trialExpired === true} onClick={() => { setEstimateTitle(est.name); setEstimateId(est._id); setEstimateTotalCost(est.totalCost); }} sx={{ '& img': { filter: 'grayscale(1) opacity(0.4)', transition: 'filter 0.15s' }, '&:hover img': { filter: 'none' } }}>
                                            <ImgElement src='/images/icons/edit.svg' sx={{ height: 20 }} />
                                        </IconButton>
                                    ) : (
                                        <IconButton size='small' onClick={() => { setEstimateTitle(est.name); setEstimateId(est._id); setEstimateTotalCost(est.totalCost); }} sx={{ color: '#bbb', '&:hover': { color: mainPrimaryColor } }}>
                                            <VisibilityIcon fontSize='small' />
                                        </IconButton>
                                    )}
                                    {permEdit && (
                                        <Tooltip title={myPkg && !myPkg.archiveEstimations ? 'Ապաակտիվ' : ''} placement='top'>
                                            <span>
                                                <IconButton size='small' disabled={!!(myPkg && !myPkg.archiveEstimations) || trialExpired === true} onClick={() => onArchive(est._id)} sx={{ '& img': { filter: 'grayscale(1) opacity(0.4)', transition: 'filter 0.15s' }, '&:hover img': { filter: myPkg && !myPkg.archiveEstimations ? 'grayscale(1) opacity(0.4)' : 'none' } }}>
                                                    <ImgElement src='/images/icons/toolbar/archive.svg' sx={{ height: 20 }} />
                                                </IconButton>
                                            </span>
                                        </Tooltip>
                                    )}
                                    {permEdit && (
                                        <IconButton size='small' disabled={trialExpired === true} onClick={() => onRemove(est._id)} sx={{ '& img': { filter: 'grayscale(1) opacity(0.4)', transition: 'filter 0.15s' }, '&:hover img': { filter: 'sepia(1) saturate(5) hue-rotate(310deg)' } }}>
                                            <ImgElement src='/images/icons/delete.svg' sx={{ height: 20 }} />
                                        </IconButton>
                                    )}
                                </Box>
                            </Box>
                        ))}
                    </Box>
                )}
            </Box>

            {estimateId &&
                estimateTitle &&
                (permEdit ? (
                    <EstimatePageDialog
                        estimateId={estimateId}
                        estimateTitle={estimateTitle}
                        onClose={() => setEstimateId(null)}
                        onConfirm={() => setDataRequested(false)}
                        readOnly={trialExpired === true}
                        // isOnlyEstInfo={session?.user && permissionsSet?.has?.('EST_CRT_BY_BNK') ? true : false}
                    />
                ) : (
                    <EstimateOnlyForViewDialog
                        estimateId={estimateId}
                        estimateTitle={estimateTitle}
                        onClose={() => setEstimateId(null)}
                        onConfirm={() => setDataRequested(false)}
                    />
                ))}

            {estimateIdForShare && estimateTitle && (
                <EstimateShareToAccountSelectionDialog
                    calledFromPage='estimates'
                    estimateId={estimateIdForShare}
                    title={estimateTitle}
                    onClose={() => {
                        setEstimateIdForShare(null);
                        setEstimateTitle(null);
                    }}
                    onConfirm={() => setDataRequested(false)}
                />
            )}

            {openCreateEstimateDialog && <CreateEstimateDialog onClose={() => setOpenCreateEstimateDialog(false)} onConfirm={() => setDataRequested(false)} />}

            <ProgressIndicator show={bigProgIndic} background='backdrop' />

            <Dialog open={limitDialogOpen} onClose={() => setLimitDialogOpen(false)} maxWidth='xs' fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
                <DialogContent sx={{ textAlign: 'center', pt: 4, pb: 2, px: 4 }}>
                    <Typography variant='h6' sx={{ fontWeight: 700, mb: 3 }}>
                        {t('Estimation Limit Reached')}
                    </Typography>
                    <Box sx={{
                        width: 90, height: 90, borderRadius: '50%',
                        border: `3px solid ${mainPrimaryColor}`,
                        backgroundColor: 'rgba(0,171,190,0.08)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        mx: 'auto', mb: 3,
                        animation: 'popIn 0.45s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                        '@keyframes popIn': {
                            '0%': { transform: 'scale(0)', opacity: 0 },
                            '60%': { transform: 'scale(1.18)', opacity: 1 },
                            '100%': { transform: 'scale(1)', opacity: 1 },
                        },
                    }}>
                        <DoDisturbAltOutlinedIcon sx={{ fontSize: 48, color: mainPrimaryColor }} />
                    </Box>
                    <Typography sx={{ color: 'text.secondary', lineHeight: 1.7, fontSize: '0.92rem' }}>
                        {t('estimationsLimit.limitReached')}
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ justifyContent: 'flex-end', px: 3, pb: 3 }}>
                    <Button onClick={() => setLimitDialogOpen(false)} variant='contained'
                        sx={{ borderRadius: '12px', backgroundColor: mainPrimaryColor, px: 4, textTransform: 'none', fontWeight: 600, '&:hover': { backgroundColor: '#008fa0' } }}>
                        {t('Close')}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
