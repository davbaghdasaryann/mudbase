import { Typography, Stack, Box, IconButton, useTheme, useMediaQuery } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';

import { useTranslation } from 'react-i18next';
import { usePathname } from 'next/navigation';

import { PageContentsProps } from '../PageContents';
import AppThemeSwitcher from './AppThemeSwitcher';
import AppHeaderAccount from './AppHeaderAccount';
import AppLangSelector from './AppLangSelector';
import Env from '../../env';
import ImgElement from '../../tsui/DomElements/ImgElement';
import { usePermissions } from '../../api/auth';
import { useMobileDrawer } from './MobileDrawerContext';
import TrialBanner from './TrialBanner';

import DashboardIcon from '@mui/icons-material/Dashboard';
import BusinessIcon from '@mui/icons-material/Business';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import DatasetIcon from '@mui/icons-material/Dataset';
import BarChartIcon from '@mui/icons-material/BarChart';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import TimelineIcon from '@mui/icons-material/Timeline';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import FunctionsIcon from '@mui/icons-material/Functions';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import SpeedIcon from '@mui/icons-material/Speed';
import RequestQuoteOutlinedIcon from '@mui/icons-material/RequestQuoteOutlined';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import StackedLineChartIcon from '@mui/icons-material/StackedLineChart';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import CorporateFareOutlinedIcon from '@mui/icons-material/CorporateFareOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import MonitorHeartOutlinedIcon from '@mui/icons-material/MonitorHeartOutlined';
import WorkOutlinedIcon from '@mui/icons-material/WorkOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';

export default function AppHeaderNoAppBar(props: PageContentsProps) {
    const { t } = useTranslation();
    const pathname = usePathname();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const { openDrawer } = useMobileDrawer();
    const { session, permissionsSet } = usePermissions();

    // Map pathnames to icons (matching navigation)
    const getPageIcon = () => {
        const p = pathname?.replace(/\/$/, '') ?? '';
        if (p === '/analysis/structural') return <AccountTreeIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
        if (p === '/analysis/comparative') return <CompareArrowsIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
        if (p === '/analysis/chronological') return <TimelineIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
        if (p === '/analysis/rentayin') return <ReceiptLongOutlinedIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
        if (p === '/analysis/kutakayin') return <FunctionsIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;

        const currentPath = pathname?.split('/')[1]; // Get first segment after /

        switch (currentPath) {
            case '': // root path renders DashboardBuilderPage
            case 'dashboard':
            case 'dashboard-builder':
                return <DashboardIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'catalog':
                return <MenuBookIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'estimates':
            case 'admin-estimates':
                return <StackedLineChartIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'users':
                return <PeopleOutlinedIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'account':
            case 'account_view':
                return <BusinessOutlinedIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'accounts':
                return <BusinessIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'schedule':
                return <CalendarMonthIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'dev':
                return <DatasetIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'analysis':
                return <BarChartIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'performance':
                return <SpeedIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'costing':
                return <RequestQuoteOutlinedIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'haymnadits':
                return <CorporateFareOutlinedIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'karavarum':
                return <ManageAccountsOutlinedIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'risk-monitoring':
                return <MonitorHeartOutlinedIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'personnel-bank':
                return <WorkOutlinedIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'shop':
                return <StorefrontOutlinedIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            case 'settings':
                if (p === '/settings/packages') return <Inventory2OutlinedIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
                if (p === '/settings/payments') return <PaymentsOutlinedIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
                return <SettingsOutlinedIcon sx={{ height: 30, width: 30, color: '#00ABBE' }} />;
            default:
                return null;
        }
    };

    const pageIcon = getPageIcon();

    return (
        <Box
            sx={{
                position: 'absolute',
                top: 0,
                right: 0,
                left: 0,
                zIndex: 1100,
                background: 'rgba(245,249,249,0.25)',
                backdropFilter: 'blur(8px) saturate(120%)',
                WebkitBackdropFilter: 'blur(8px) saturate(120%)',
                boxShadow: '0 4px 24px rgba(0, 171, 190, 0.06)',
            }}
        >
            <Stack
                direction='row'
                alignItems='center'
                spacing={1}
                sx={{
                    height: { xs: 56, md: 64 },
                    px: { xs: 1.5, sm: 2, md: 3 },
                }}
            >
                {isMobile && (
                    <IconButton color='inherit' aria-label='open menu' onClick={openDrawer} sx={{ mr: 0.5 }}>
                        <MenuIcon />
                    </IconButton>
                )}
                {props.title && (
                    <Stack direction='row' alignItems='center' spacing={1.5} sx={{ flexGrow: 1, minWidth: 0 }}>
                        {pageIcon && (
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                {pageIcon}
                            </Box>
                        )}
                        <Typography
                            variant='h6'
                            sx={{
                                fontWeight: 600,
                                color: '#00ABBE',
                                letterSpacing: '0.02em',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                            }}
                        >
                            {t(props.title)}
                        </Typography>
                    </Stack>
                )}
                {!props.title && <Box sx={{ flexGrow: 1 }} />}

                <TrialBanner />
                {/* <AppLangSelector /> */}
                {/* <AppThemeSwitcher /> */}
                <AppHeaderAccount {...props} />
            </Stack>
        </Box>
    );
}
