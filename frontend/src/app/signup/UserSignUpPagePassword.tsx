'use client';

import React from 'react';
import { Box, Stack, Typography } from '@mui/material';
import Image from 'next/image';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import * as F from 'tsui/Form';
import * as Api from 'api';
import PageDialog from '../../tsui/PageDialog';
import PageText from '../../components/PageText';
import { raiseError } from '../../lib/app_errors';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';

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
                flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
                justifyContent: 'center', gap: 0.75, py: 1.5, px: 1, borderRadius: 2,
                cursor: 'pointer', userSelect: 'none',
                border: selected ? '2px solid #00a3b4' : '2px solid #e0e0e0',
                bgcolor: selected ? 'rgba(0,163,180,0.07)' : '#fafafa',
                transition: 'border-color 0.15s, background-color 0.15s',
                '&:hover': { borderColor: '#00a3b4', bgcolor: 'rgba(0,163,180,0.04)' },
            }}
        >
            <Box sx={{ color: selected ? '#00a3b4' : '#9ca3af', transition: 'color 0.15s' }}>{icon}</Box>
            <Typography sx={{ fontWeight: 600, fontSize: '0.82rem', color: selected ? '#00695c' : '#374151', textAlign: 'center' }}>{title}</Typography>
            <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary', textAlign: 'center', lineHeight: 1.3 }}>{subtitle}</Typography>
        </Box>
    );
}

export default function UserSignUpPagePassword() {
    const form = F.useInputForm();
    const router = useRouter();
    const [t] = useTranslation();
    const [signUpComplete, setSignUpComplete] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [accountType, setAccountType] = React.useState<AccountType>('company');

    const onSubmit = React.useCallback(async (evt: F.InputFormEvent) => {
        setBusy(true);
        try {
            const password = evt.data.newPassword;
            const confirmPassword = evt.data.confirmPassword;
            if (password !== confirmPassword) { raiseError("Passwords don't match"); return; }

            try { localStorage.setItem(LS_KEY, accountType); } catch (_) {}

            await Api.requestPublic({
                command: 'signup/submit',
                json: { email: evt.data.email, firstName: evt.data.firstName, lastName: evt.data.lastName, password },
            });
            setSignUpComplete(true);
        } finally {
            setBusy(false);
        }
    }, [accountType]);

    const onSubmissionClose = React.useCallback(() => { router.push('/login'); }, [router]);

    if (signUpComplete) {
        return (
            <PageDialog type='confirm' title='signup.received_title' confirmLabel='Close' size='sm' modeless onConfirm={onSubmissionClose}>
                <Stack direction='column' spacing={2}>
                    <PageText text='signup.received_message' />
                </Stack>
            </PageDialog>
        );
    }

    return (
        <>
            <Box sx={{ display: { xs: 'flex', sm: 'none' }, position: 'fixed', top: 24, left: '50%', transform: 'translateX(-50%)', zIndex: 10 }}>
                <Image src='/images/logo_square.svg' alt='Mudbase' width={52} height={52} />
            </Box>

            <F.PageFormDialog
                type='confirm'
                title='Sign Up'
                form={form}
                size='sm'
                onSubmit={onSubmit}
                loading={busy}
                modeless
                onCancel={() => router.push('/login')}
                slotProps={{
                    cancelButton: { label: 'Back to Login', variant: 'text', sx: { width: '100%', color: 'text.secondary', '&:hover': { backgroundColor: 'transparent', color: 'primary.main' } } } as any,
                    submitButton: { label: 'Sign Up', sx: { width: '100%', borderRadius: '8px' } },
                }}
            >
                <Box sx={{ display: 'flex', gap: 1.5, mb: 1, width: '100%' }}>
                    <TypeCard
                        value='company' current={accountType}
                        icon={<BusinessOutlinedIcon sx={{ fontSize: 28 }} />}
                        title={t('Legal entity')}
                        subtitle={t('Company or organization')}
                        onClick={() => setAccountType('company')}
                    />
                    <TypeCard
                        value='individual' current={accountType}
                        icon={<PersonOutlinedIcon sx={{ fontSize: 28 }} />}
                        title={t('Individual')}
                        subtitle={t('Private person / client')}
                        onClick={() => setAccountType('individual')}
                    />
                </Box>

                <F.InputText id='email' label='Email' xsMax validate='email' required autocomplete='email' />
                <F.InputText id='firstName' label='First Name' required xsMax />
                <F.InputText id='lastName' label='Last Name' required xsMax />
                <F.InputText required type='password' xsMax validate='password' id='newPassword' label='Password' placeholder='Enter Password' autocomplete='off' />
                <F.InputText required type='password' validate='password' xsMax id='confirmPassword' label='Confirm Password' placeholder='Confirm Password' />
            </F.PageFormDialog>
        </>
    );
}
