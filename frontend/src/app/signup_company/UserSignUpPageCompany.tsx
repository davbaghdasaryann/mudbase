'use client';

import React from 'react';
import { Box, Checkbox, FormControl, FormControlLabel, FormLabel, Stack, Typography } from '@mui/material';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import { useTranslation } from 'react-i18next';
import * as F from 'tsui/Form';
import * as Api from 'api';
import PageDialog from '../../tsui/PageDialog';
import { accountActivities, AccountActivity, allFinancialIds } from '../../tsmudbase/company_activities';
import PageText from '../../components/PageText';
import { useRouter } from 'next/navigation';
import { authSignOut } from '../../api/auth';

type AccountType = 'company' | 'individual';
const LS_KEY = 'mudbase_signup_type';

function TypeCard({ value, current, icon, title, subtitle, onClick }: {
    value: AccountType; current: AccountType;
    icon: React.ReactNode; title: string; subtitle: string;
    onClick: () => void;
}) {
    const selected = value === current;
    return (
        <Box
            onClick={onClick}
            sx={{
                flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                gap: 1, py: 2, px: 1.5, borderRadius: 2, cursor: 'pointer', userSelect: 'none',
                border: selected ? '2px solid #00a3b4' : '2px solid #e0e0e0',
                bgcolor: selected ? 'rgba(0,163,180,0.06)' : '#fafafa',
                transition: 'border-color 0.15s, background-color 0.15s',
                '&:hover': { borderColor: '#00a3b4', bgcolor: 'rgba(0,163,180,0.04)' },
            }}
        >
            <Box sx={{ color: selected ? '#00a3b4' : '#9ca3af', transition: 'color 0.15s' }}>{icon}</Box>
            <Typography sx={{ fontWeight: 600, fontSize: '0.9rem', color: selected ? '#00695c' : '#374151' }}>{title}</Typography>
            <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary', textAlign: 'center', lineHeight: 1.3 }}>{subtitle}</Typography>
        </Box>
    );
}

export default function UserSignUpPageCompany() {
    const { t } = useTranslation();
    const router = useRouter();

    const form = F.useInputForm();
    const [signUpComplete, setSignUpComplete] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [accountType, setAccountType] = React.useState<AccountType>(() => {
        try { return (localStorage.getItem(LS_KEY) as AccountType) || 'company'; } catch (_) { return 'company'; }
    });
    const [selected, setSelected] = React.useState<string[]>([]);
    const selectedRef = React.useRef<string[]>(selected);

    const handleActivityChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const value = event.target.value;
        if (allFinancialIds.includes(value)) {
            setSelected([value]);
            selectedRef.current = [value];
        } else {
            let current = selectedRef.current.filter(v => !allFinancialIds.includes(v));
            let newArr: string[] = [];
            if (current.includes(value)) {
                newArr = current.filter(v => v !== value);
                if (newArr.length === 0) newArr = [value];
            } else {
                newArr = [...current, value];
                if (newArr.length > 4) newArr = current;
            }
            setSelected(newArr);
            selectedRef.current = newArr;
        }
    };

    const onSubmit = React.useCallback(async (evt: F.InputFormEvent) => {
        setBusy(true);
        try {
            if (accountType === 'individual') {
                await Api.requestSession({ command: 'signup/individual', json: evt.data });
            } else {
                if (selectedRef.current.length === 0 || !evt.isData()) { setBusy(false); return; }
                await Api.requestSession({ command: 'signup/company', json: { ...evt.data, accountActivity: selectedRef.current } });
            }
            try { localStorage.removeItem(LS_KEY); } catch (_) {}
            setSignUpComplete(true);
        } finally {
            setBusy(false);
        }
    }, [accountType]);

    const onClose = React.useCallback(() => { authSignOut(); router.replace('/login'); }, [router]);

    if (signUpComplete) {
        return (
            <PageDialog type='confirm' title='signup.received_title' confirmLabel='Close' size='sm' modeless onClose={onClose} onConfirm={onClose}>
                <Stack direction='column' spacing={2}>
                    <PageText text={accountType === 'individual' ? 'signup.signup_company_received_message' : 'signup.signup_company_received_message'} />
                </Stack>
            </PageDialog>
        );
    }

    return (
        <F.PageFormDialog
            type='confirm'
            title={accountType === 'company' ? 'Create company' : 'Create account'}
            form={form}
            size='lg'
            onSubmit={onSubmit}
            onClose={() => router.replace('/')}
            loading={busy}
            modeless
        >
            {/* Account type selector */}
            <Box sx={{ display: 'flex', gap: 2, mb: 2, width: '100%' }}>
                <TypeCard
                    value='company' current={accountType}
                    icon={<BusinessOutlinedIcon sx={{ fontSize: 32 }} />}
                    title={t('Legal entity')}
                    subtitle={t('Company, organization or individual entrepreneur')}
                    onClick={() => setAccountType('company')}
                />
                <TypeCard
                    value='individual' current={accountType}
                    icon={<PersonOutlinedIcon sx={{ fontSize: 32 }} />}
                    title={t('Individual')}
                    subtitle={t('Private person / client')}
                    onClick={() => setAccountType('individual')}
                />
            </Box>

            {accountType === 'company' ? (
                <>
                    <F.InputText id='companyName' label='Company Name' required xsThird />
                    <F.InputText id='director' label='Director full name' xsThird />
                    <F.InputText id='establishedAt' label='Founded' xsThird />
                    <F.InputText id='phoneNumber' label='Phone Number' xsThird validate='tel' />
                    <F.InputText id='companyTin' label='Company TIN' required maxLength={8} xsThird />
                    <F.InputText id='lawAddress' label='Legal address' required xsThird />
                    <F.InputText id='address' label='Activity Address' xsThird />
                    <F.InputText id='email' label='Email' xsThird validate='email' required />
                    <F.InputText id='website' label='Website' xsThird />
                    <FormControl component='fieldset' sx={{ mt: 2, width: '100%' }}>
                        <FormLabel component='legend' sx={{ color: 'text.primary', '&.Mui-focused': { color: 'text.primary' } }}>
                            {t('Choose Activities')}
                        </FormLabel>
                        <Box display='flex' flexWrap='wrap'>
                            {accountActivities.map(activity => (
                                <FormControlLabel
                                    key={activity.id}
                                    value={activity.id}
                                    control={<Checkbox checked={selected.includes(activity.id)} onChange={handleActivityChange} size='medium' />}
                                    label={t(activity.label)}
                                    sx={{ mr: 2 }}
                                />
                            ))}
                        </Box>
                    </FormControl>
                    <F.InputText form={form} maxLength={800} multiline={{ minRows: 3, maxRows: 4 }} id='companyInfo' label='About Company' xsMax />
                </>
            ) : (
                <>
                    <F.InputText id='phoneNumber' label='Phone Number' xsMax validate='tel' />
                    <F.InputText id='email' label='Email' xsMax validate='email' required />
                </>
            )}
        </F.PageFormDialog>
    );
}
