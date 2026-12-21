'use client';

import { Box, Typography } from '@mui/material';
import StackedLineChartIcon from '@mui/icons-material/StackedLineChart';
import { useTranslation } from 'react-i18next';
import PageContents from '@/components/PageContents';
import { PageButton } from '@/tsui/Buttons/PageButton';
import { mainPrimaryColor } from '@/theme';

export default function KutakayinPage() {
    const { t } = useTranslation();

    return (
        <PageContents title={t('Kutakayin')}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 180px)', gap: 2 }}>
                <StackedLineChartIcon sx={{ fontSize: 90, color: mainPrimaryColor, opacity: 0.25 }} />
                <Typography variant='h6' color='text.secondary' sx={{ fontWeight: 400 }}>{t('No analytics created yet')}</Typography>
                <PageButton
                    variant='outlined' label={t('Create')} size='large'
                    onClick={() => {}}
                    sx={{ borderRadius: '25px', height: '40px', mt: 1, '&:hover': { backgroundColor: mainPrimaryColor, color: '#fff', borderColor: mainPrimaryColor } }}
                />
            </Box>
        </PageContents>
    );
}
