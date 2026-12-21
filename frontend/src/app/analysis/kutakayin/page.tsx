'use client';

import { Box, Typography } from '@mui/material';
import StackedLineChartIcon from '@mui/icons-material/StackedLineChart';
import { useTranslation } from 'react-i18next';
import PageContents from '@/components/PageContents';
import { mainPrimaryColor } from '@/theme';

export default function KutakayinPage() {
    const { t } = useTranslation();

    return (
        <PageContents>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, py: 10, gap: 2 }}>
                <StackedLineChartIcon sx={{ fontSize: 72, color: mainPrimaryColor, opacity: 0.2 }} />
                <Typography variant='h6' color='text.secondary' sx={{ fontWeight: 400 }}>
                    {t('Kutakayin')}
                </Typography>
            </Box>
        </PageContents>
    );
}
