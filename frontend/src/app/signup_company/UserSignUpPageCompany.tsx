'use client';

import React from 'react';
import { Box, Checkbox, FormControl, FormControlLabel, FormLabel, Stack, Typography } from '@mui/material';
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

export default function UserSignUpPageCompany() {
    const { t } = useTranslation();
    const router = useRouter();

    const form = F.useInputForm();
    const [signUpComplete, setSignUpComplete] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [accountType, setAccountType] = React.useState<AccountType>('company');
    const [userEmail, setUserEmail] = React.useState<string>('');

    React.useEffect(() => {
        Api.requestSession<{ signupAccountType?: string; email?: string }>({ command: 'profile/get' })
            .then(profile => {
                if (profile?.email) setUserEmail(profile.email);
                const t = profile?.signupAccountType;
                if (t === 'individual' || t === 'company') setAccountType(t);
                else {
                    try {
                        const stored = localStorage.getItem(LS_KEY) as AccountType;
                        if (stored === 'individual' || stored === 'company') setAccountType(stored);
                    } catch (_) {}
                }
            })
            .catch(() => {
                try {
                    const stored = localStorage.getItem(LS_KEY) as AccountType;
                    if (stored === 'individual' || stored === 'company') setAccountType(stored);
                } catch (_) {}
            });
    }, []);
    const [selected, setSelected] = React.useState<string[]>([]);
    const selectedRef = React.useRef<string[]>(selected);
    const [activityError, setActivityError] = React.useState(false);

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
                if (selectedRef.current.length === 0) { setActivityError(true); setBusy(false); return; }
                if (!evt.isData()) { setBusy(false); return; }
                setActivityError(false);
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
            key={accountType}
            type='confirm'
            title={accountType === 'company' ? 'Create company' : 'Create account'}
            form={form}
            size={accountType === 'company' ? 'lg' : 'sm'}
            onSubmit={onSubmit}
            onClose={() => router.replace('/')}
            loading={busy}
            modeless
        >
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
                    <FormControl component='fieldset' sx={{ mt: 2, width: '100%' }} error={activityError}>
                        <FormLabel component='legend' required sx={{ color: activityError ? 'error.main' : 'text.primary', '&.Mui-focused': { color: 'text.primary' } }}>
                            {t('Choose Activities')}{activityError && <span style={{ marginLeft: 8, fontSize: '0.8rem' }}>{t('Please select at least one activity')}</span>}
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
                    <F.InputText id='email' label='Email' xsMax validate='email' value={userEmail} readonly />
                    <F.InputText id='phoneNumber' label='Phone Number' xsMax validate='tel' />
                </>
            )}
        </F.PageFormDialog>
    );
}
