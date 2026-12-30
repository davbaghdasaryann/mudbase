'use client';

import React, { useEffect, useState } from 'react';

import { useTranslation } from 'react-i18next';
import { Box, Stack, Tab, Typography } from '@mui/material';
import { TabContext, TabList } from '@mui/lab';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import EngineeringOutlinedIcon from '@mui/icons-material/EngineeringOutlined';
import InventoryOutlinedIcon from '@mui/icons-material/InventoryOutlined';


import PageContents from '@/components/PageContents';
import AccountOffersPage from './AccountOffers';
import AboutCompanyPage from './AccountAboutCompany';
import AboutIndividualPage from './AccountAboutIndividual';
import UserAvatarComponent from '../../components/UserAvatarComponent';
import { usePermissions } from '../../api/auth';

import * as Api from 'api';
import { useApiFetchOne } from '../../components/ApiDataFetch';

import CompanyHeaderComponent from './CompanyHeaderComponent';
import { companyLogoAvatarSize, companyLogoMarginTop } from '@/app/account/CompanyLogoComponent';
import { mainNavigationDrawerWidth } from '@/theme';
import SpacerComponent from '../../components/SpacerComponent';


export default function AccountPage() {
    type TabValue = 'labor' | 'material' | 'aboutCompany';

    const { session, permissionsSet } = usePermissions();
    const { t } = useTranslation();

    const defaultTab: TabValue = 'aboutCompany';

    const savedTab = typeof window !== 'undefined' ? localStorage.getItem('selectedTab') as TabValue | null : null;
    const [value, setValue] = useState<TabValue>(savedTab || defaultTab);
    const [individualName, setIndividualName] = useState<string>('');
    const [individualUser, setIndividualUser] = useState<Api.ApiUser | undefined>();

    useEffect(() => {
        const storedTab = localStorage.getItem('selectedTab') as TabValue | null;
        if (!storedTab) {
            localStorage.setItem('selectedTab', defaultTab);
            setValue(defaultTab);
        }
    }, [defaultTab]);


    const handleChange = (event: React.SyntheticEvent, newValue: TabValue) => {
        setValue(newValue);
        localStorage.setItem('selectedTab', newValue);
    };


    const apiData = useApiFetchOne<Api.ApiAccount>({
        api: {
            command: 'profile/get_account',
        },
    });

    const accountTypeLoaded = !apiData.loading;
    const isIndividual = apiData.data?.accountType === 'individual';
    const pageTitle = accountTypeLoaded ? (isIndividual ? t('My Account') : t('My Company')) : '';

    useEffect(() => {
        if (isIndividual && value !== 'aboutCompany') {
            setValue('aboutCompany');
            localStorage.setItem('selectedTab', 'aboutCompany');
        }
    }, [isIndividual]);

    useEffect(() => {
        if (!isIndividual) return;
        Api.requestSession<Api.ApiUser>({ command: 'profile/get' }).then(user => {
            if (user) {
                setIndividualUser(user);
                setIndividualName([user.firstName, user.lastName].filter(Boolean).join(' '));
            }
        });
    }, [isIndividual]);

    if (!accountTypeLoaded) {
        return <PageContents title='' sx={{ backgroundColor: '#F5F9F9' }} />;
    }

    return (
        <PageContents title={pageTitle} sx={{backgroundColor: '#F5F9F9'}}>
            {isIndividual ? (
                <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    alignItems={{ xs: 'center', sm: 'flex-end' }}
                    spacing={{ xs: 1, sm: 4 }}
                    sx={{ w: 1, pl: { xs: 2, sm: 5 }, pr: 2, pb: { xs: 1, sm: 0 } }}
                >
                    <UserAvatarComponent
                        user={individualUser}
                        size={112}
                        onUploaded={filename => setIndividualUser(prev => prev ? { ...prev, profileAvatar: filename } : prev)}
                    />
                    <Typography sx={{
                        position: 'relative', bottom: { xs: 0, sm: 28 },
                        fontSize: { xs: '1.2rem', sm: '2.125rem' }, fontWeight: 600,
                        textAlign: { xs: 'center', sm: 'left' },
                    }}>
                        {individualName || ' '}
                    </Typography>
                    <SpacerComponent />
                </Stack>
            ) : (
                <CompanyHeaderComponent account={apiData.data} onDataChanged={() => apiData.invalidate()} />
            )}

            <TabContext value={value}>
                <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                    <TabList onChange={handleChange}>
                        {isIndividual
                            ? <Tab icon={<BusinessOutlinedIcon />} iconPosition="start" label={t('My Profile')} value='aboutCompany' />
                            : <Tab icon={<BusinessOutlinedIcon />} iconPosition="start" label={t('About My Company')} value='aboutCompany' />
                        }
                        {!isIndividual && session?.user && permissionsSet?.has?.('OFF_VW_LOC_LBR') && <Tab icon={<EngineeringOutlinedIcon />} iconPosition="start" label={t('My Labors')} value='labor' />}
                        {!isIndividual && session?.user && permissionsSet?.has?.('OFF_VW_LOC_MTRL') && <Tab icon={<InventoryOutlinedIcon />} iconPosition="start" label={t('My Materials')} value='material' />}
                    </TabList>
                </Box>
            </TabContext>

            {!isIndividual && (value === 'labor' && permissionsSet?.has?.('OFF_VW_LOC_LBR')) && <AccountOffersPage offerType={value} accountViewId={session?.user.accountId} canEdit={true} />}
            {!isIndividual && (value === 'material' && permissionsSet?.has?.('OFF_VW_LOC_MTRL')) && <AccountOffersPage offerType={value} accountViewId={session?.user.accountId} canEdit={true} />}
            {value === 'aboutCompany' && !isIndividual && <AboutCompanyPage account={apiData.data} onDataChanged={() => apiData.invalidate()} />}
            {value === 'aboutCompany' && isIndividual && (
                <AboutIndividualPage
                    onNameChanged={(fn, ln) => setIndividualName([fn, ln].filter(Boolean).join(' '))}
                />
            )}
        </PageContents>
    );
}
