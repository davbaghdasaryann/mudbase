import React from 'react';
import {usePathname, useRouter} from 'next/navigation';

import {NavigationPageItem, type Navigation} from '@toolpad/core';

import {Box, ListItem, ListItemText, Collapse, List, ListItemButton, Drawer, ListItemIcon, Divider, useTheme, useMediaQuery, Stack, Tooltip} from '@mui/material';

import Link from 'next/link';

import ExpandMore from '@mui/icons-material/ExpandMore';
import ExpandLess from '@mui/icons-material/ExpandLess';

import BarChartIcon from '@mui/icons-material/BarChart';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import TimelineIcon from '@mui/icons-material/Timeline';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import StackedLineChartIcon from '@mui/icons-material/StackedLineChart';
import FunctionsIcon from '@mui/icons-material/Functions';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SpeedIcon from '@mui/icons-material/Speed';
import RequestQuoteOutlinedIcon from '@mui/icons-material/RequestQuoteOutlined';
import DashboardIcon from '@mui/icons-material/Dashboard';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import ContactMailIcon from '@mui/icons-material/ContactMail';
import DatasetIcon from '@mui/icons-material/Dataset';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import SupervisorAccountOutlinedIcon from '@mui/icons-material/SupervisorAccountOutlined';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import MonitorHeartOutlinedIcon from '@mui/icons-material/MonitorHeartOutlined';
import CorporateFareOutlinedIcon from '@mui/icons-material/CorporateFareOutlined';
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import WorkOutlinedIcon from '@mui/icons-material/WorkOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';

import {PageContentsProps} from '../PageContents';

import {useTranslation} from 'react-i18next';
import Env from '../../env';
import {usePermissions} from '../../api/auth';
import * as Api from 'api';
import {isPathnameEqual} from '../../lib/urllib';
import ImgElement from '../../tsui/DomElements/ImgElement';
import {facebookUrl, instagramUrl, telegramUrl, youtubeChannelUrl} from '@/theme';
import {useMobileDrawer} from './MobileDrawerContext';
import {useMyPackage} from '@/hooks/useMyPackage';
import {useTrialExpired} from '@/hooks/useTrialExpired';

export const drawerWidth = 300;
const listItemIconSize = 34;

export default function MainNavigationNoAppBar(props: PageContentsProps) {
    const theme = useTheme();
    const pathname = usePathname();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const { open: mobileOpen, closeDrawer } = useMobileDrawer();
    const { t } = useTranslation();

    const [openItems, setOpenItems] = React.useState<Record<string, boolean>>({});

    React.useEffect(() => {
        if (isMobile) closeDrawer();
    }, [pathname, isMobile, closeDrawer]);

    // Auto-open any accordion whose child path matches the current pathname.
    // Never auto-close — only manual toggle closes it.
    React.useEffect(() => {
        if (pathname.startsWith('/analysis/')) {
            setOpenItems(prev => prev['analysis'] ? prev : { ...prev, analysis: true });
        }
        if (pathname.startsWith('/settings/')) {
            setOpenItems(prev => prev['settings'] ? prev : { ...prev, settings: true });
        }
    }, [pathname]);

    const {nav} = useMainNavigation();
    const { permissionsSet } = usePermissions();
    const isSuperAdmin = permissionsSet?.has('ALL') || permissionsSet?.has('USR_FCH_ALL') || permissionsSet?.has('ACC_FCH');
    const myPkg = useMyPackage();
    const trialExpired = useTrialExpired();

    const isNavLocked = React.useCallback((href: string): boolean => {
        const isAllowedWhenExpired = href.startsWith('/estimates') || href.startsWith('/settings/packages');
        if (trialExpired && !isAllowedWhenExpired) return true;

        const isRestrictable = href.startsWith('/costing') || href.startsWith('/performance') || href.startsWith('/analysis');
        if (!isRestrictable) return false;
        if (myPkg === undefined) return false; // still loading — default to unlocked
        if (myPkg === null) return false; // no package = full access
        if (href.startsWith('/costing')) return !myPkg.costing;
        if (href.startsWith('/performance')) return !myPkg.performance;
        if (href.startsWith('/analysis')) return !myPkg.analysis;
        return false;
    }, [myPkg, trialExpired]);

    const [iconColor, setIconColor] = React.useState(theme.palette.mode === 'dark' ? 'white' : '#006EA0');

    React.useEffect(() => {
        setIconColor(theme.palette.mode === 'dark' ? 'white' : '#006EA0');
    }, [theme]);

    const handleToggle = React.useCallback((segment: string) => {
        setOpenItems((prev) => ({...prev, [segment]: !prev[segment]}));
    }, []);

    const renderNavItems = React.useCallback(
        (items: Navigation, path: string, depth: number) => {
            const renderPageItem = (item: NavigationPageItem, path: string, depth: number) => {
                const segment = item.segment!;
                const href = `${path}/${segment}`;
                const isActive = isPathnameEqual(pathname, href);

                if (segment === 'risk-monitoring') {
                    return (
                        <ListItem key={href} sx={{ px: 1, py: 0, overflowX: 'hidden' }}>
                            <ListItemButton
                                disableRipple
                                sx={{
                                    opacity: 0.38,
                                    cursor: 'default',
                                    borderRadius: 1,
                                    '& .MuiListItemIcon-root': { color: iconColor },
                                    '& .MuiSvgIcon-root': { color: iconColor },
                                    '&:hover': { backgroundColor: 'transparent' },
                                }}
                            >
                                {item.icon && <ListItemIcon sx={{ minWidth: listItemIconSize, mr: 1.2 }}>{item.icon}</ListItemIcon>}
                                <ListItemText
                                    primary={
                                        <Tooltip
                                            title={"Մշակման փուլում"}
                                            placement='right'
                                            slotProps={{
                                                popper: { sx: { zIndex: 2000 } },
                                                tooltip: {
                                                    sx: {
                                                        backgroundColor: 'rgba(0,171,190,0.12)',
                                                        backdropFilter: 'blur(8px)',
                                                        color: '#00ABBE',
                                                        border: '1px solid rgba(0,171,190,0.25)',
                                                        borderRadius: '20px',
                                                        fontSize: '0.72rem',
                                                        px: 1.5,
                                                        py: 0.4,
                                                        boxShadow: 'none',
                                                    },
                                                },
                                            }}
                                        >
                                            <Box component='span' sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                                                            {item.title}
                                                            <BuildOutlinedIcon sx={{ fontSize: '0.75rem', color: '#00ABBE !important', flexShrink: 0 }} />
                                                        </Box>
                                        </Tooltip>
                                    }
                                />
                            </ListItemButton>
                        </ListItem>
                    );
                }

                const locked = isNavLocked(href);

                const handleClick = (e: React.MouseEvent) => {
                    if (locked) { e.preventDefault(); return; }
                    if (isActive) {
                        // Already on this page — force full reload to reset to initial state
                        e.preventDefault();
                        window.location.href = href;
                        return;
                    }
                    if (isMobile) closeDrawer();
                };

                const listItemContent = (
                    <ListItem sx={{px: 1, py: 0, overflowX: 'hidden'}}>
                        <ListItemButton
                            selected={isActive}
                            component={Link}
                            href={href}
                            onClick={handleClick}
                            sx={{
                                textDecoration: 'none',
                                opacity: locked ? 0.4 : 1,
                                pointerEvents: locked ? 'none' : undefined,
                                cursor: locked ? 'default' : undefined,
                                '& .MuiListItemIcon-root': { color: iconColor },
                                '& .MuiSvgIcon-root': { color: iconColor },
                                // Active state: teal text, icon, svg, and img
                                '&.Mui-selected': { backgroundColor: 'transparent', color: '#00abbe' },
                                '&.Mui-selected .MuiListItemIcon-root': { color: '#00abbe' },
                                '&.Mui-selected .MuiSvgIcon-root': { color: '#00abbe' },
                                '&.Mui-selected img': { filter: 'brightness(0) saturate(100%) invert(56%) sepia(63%) saturate(1127%) hue-rotate(149deg) brightness(91%) contrast(103%)' },
                                '&.Mui-selected:hover': { backgroundColor: 'rgba(0, 171, 190, 0.08)' },
                            }}
                        >
                            {item.icon && <ListItemIcon sx={{minWidth: listItemIconSize, mr: 1.2}}>{item.icon}</ListItemIcon>}
                            <ListItemText
                                primary={
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                        {item.title}
                                        {(segment === 'dashboard-builder' || segment === 'costing' || segment === 'haymnadits' || segment === 'schedule' || segment === 'performance') && (
                                            <Box component='span' sx={{
                                                fontSize: '0.75rem',
                                                fontWeight: 600,
                                                color: '#00ABBE',
                                                flexShrink: 0,
                                                lineHeight: 1,
                                            }}>
                                                β
                                            </Box>
                                        )}
                                    </Box>
                                }
                            />
                        </ListItemButton>
                    </ListItem>
                );

                if (locked) {
                    return (
                        <Tooltip title="Ապաակտիվ" placement="right" key={href}>
                            <Box sx={{ display: 'block' }}>{listItemContent}</Box>
                        </Tooltip>
                    );
                }
                return listItemContent;
            };

            const renderPageItemChildren = (item: NavigationPageItem, path: string, depth: number) => {
                const segment = item.segment!;
                const href = `${path}/${segment}`;
                const locked = isNavLocked(href);
                return (
                    <>
                        <ListItem sx={{px: 1, py: 0, overflowX: 'hidden'}}>
                            <ListItemButton
                                onClick={locked ? undefined : () => handleToggle(segment)}
                                selected={!locked && isPathnameEqual(pathname, href)}
                                sx={{
                                    opacity: locked ? 0.4 : 1,
                                    pointerEvents: locked ? 'none' : undefined,
                                    cursor: locked ? 'default' : undefined,
                                    '& .MuiListItemIcon-root': { color: iconColor },
                                    '& .MuiSvgIcon-root': { color: iconColor },
                                    '&.Mui-selected': { backgroundColor: 'transparent', color: '#00abbe' },
                                    '&.Mui-selected .MuiListItemIcon-root': { color: '#00abbe' },
                                    '&.Mui-selected .MuiSvgIcon-root': { color: '#00abbe' },
                                    '&.Mui-selected img': { filter: 'brightness(0) saturate(100%) invert(56%) sepia(63%) saturate(1127%) hue-rotate(149deg) brightness(91%) contrast(103%)' },
                                    '&.Mui-selected:hover': { backgroundColor: 'rgba(0, 171, 190, 0.08)' },
                                }}
                            >
                                {item.icon && <ListItemIcon sx={{minWidth: listItemIconSize, mr: 1.2}}>{item.icon}</ListItemIcon>}
                                <ListItemText
                                    primary={
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                            {item.title}
                                            {segment === 'analysis' && (
                                                <Box component='span' sx={{
                                                    fontSize: '0.75rem',
                                                    fontWeight: 600,
                                                    color: '#00ABBE',
                                                    flexShrink: 0,
                                                    lineHeight: 1,
                                                }}>
                                                    β
                                                </Box>
                                            )}
                                        </Box>
                                    }
                                />
                                {openItems[segment] ? <ExpandLess /> : <ExpandMore />}
                            </ListItemButton>
                        </ListItem>

                        <Collapse in={!!openItems[segment]} timeout='auto' unmountOnExit>
                            <List component='div' disablePadding sx={{mb: 1, pl: 2 * (depth + 1)}}>
                                {renderNavItems(item.children!, href, depth + 1)}
                            </List>
                        </Collapse>
                    </>
                );
            };

            return items.map((item, index) => {
                if (item.kind === 'page' || item.kind === undefined) {
                    return (
                        <React.Fragment key={`${depth}-${index}`}>
                            {item.children ? renderPageItemChildren(item, path, depth) : renderPageItem(item, path, depth)}
                        </React.Fragment>
                    );
                }

                if (item.kind === 'divider') {
                    return <Divider key={`${depth}-${index}`} />;
                }

                return <React.Fragment key={`${depth}-${index}`} />;
            });
        },
        [iconColor, pathname, openItems, handleToggle, isMobile, closeDrawer, isNavLocked]
    );

    const drawerContent = (
        <>
            <Link href='/' onClick={isMobile ? closeDrawer : undefined}>
                <Box sx={{p: 2, cursor: 'pointer'}}>
                    <ImgElement src='/images/mudbase_header_title.svg' sx={{ml: 1, height: 30}} />
                </Box>
            </Link>

            <List sx={{ pb: 0 }}>{renderNavItems(nav, '', 0)}</List>

            <List sx={{ px: 1, pt: 0, pb: 0 }}>
                {([
                    ...(!isSuperAdmin ? [
                        { labelKey: 'Personnel Bank', icon: <WorkOutlinedIcon /> },
                        { labelKey: 'Shop', icon: <StorefrontOutlinedIcon /> },
                    ] : []),
                    { labelKey: 'Karavarium', icon: <ManageAccountsOutlinedIcon /> },
                    { labelKey: 'Guide', icon: <AutoStoriesOutlinedIcon /> },
                ] as { labelKey: string; icon: React.ReactNode }[]).map((item) => (
                    <ListItem key={item.labelKey} sx={{ px: 0, py: 0 }}>
                        <ListItemButton
                            disableRipple
                            sx={{
                                opacity: 0.38,
                                cursor: 'default',
                                borderRadius: 1,
                                '& .MuiListItemIcon-root': { color: iconColor },
                                '& .MuiSvgIcon-root': { color: iconColor },
                                '&:hover': { backgroundColor: 'transparent' },
                            }}
                        >
                            <ListItemIcon sx={{ minWidth: listItemIconSize, mr: 1.2 }}>{item.icon}</ListItemIcon>
                            <ListItemText
                                primary={
                                    <Tooltip
                                        title={"Մշակման փուլում"}
                                        placement='right'
                                        slotProps={{
                                            popper: { sx: { zIndex: 2000 } },
                                            tooltip: {
                                                sx: {
                                                    backgroundColor: 'rgba(0,171,190,0.12)',
                                                    backdropFilter: 'blur(8px)',
                                                    color: '#00ABBE',
                                                    border: '1px solid rgba(0,171,190,0.25)',
                                                    borderRadius: '20px',
                                                    fontSize: '0.72rem',
                                                    px: 1.5,
                                                    py: 0.4,
                                                    boxShadow: 'none',
                                                },
                                            },
                                        }}
                                    >
                                        <Box component='span' sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                                                            {t(item.labelKey)}
                                                            <BuildOutlinedIcon sx={{ fontSize: '0.75rem', color: '#00ABBE !important', flexShrink: 0 }} />
                                                        </Box>
                                    </Tooltip>
                                }
                            />
                        </ListItemButton>
                    </ListItem>
                ))}
            </List>

            <Stack component='nav' spacing={1.5} sx={{mb: 0.8, mt: 'auto', width: '100%'}}>
                <Divider />
                <Stack direction='row' justifyContent='center' alignItems='center' spacing={4} sx={{width: '100%'}}>
                    <Link href={facebookUrl} target='_blank' rel='noopener noreferrer'>
                        <ImgElement src='/images/icons/facebook_nav_bar.svg' sx={{height: 25, transition: 'filter 0.2s', filter: 'brightness(0) saturate(100%) invert(38%) sepia(100%) saturate(300%) hue-rotate(165deg) brightness(98%) contrast(100%)', '&:hover': {filter: 'brightness(0) saturate(100%) invert(38%) sepia(100%) saturate(300%) hue-rotate(165deg) brightness(75%) contrast(100%)'}}} />
                    </Link>
                    <Link href={telegramUrl} target='_blank' rel='noopener noreferrer'>
                        <ImgElement src='/images/icons/telegram_nav_bar.svg' sx={{height: 25, transition: 'filter 0.2s', filter: 'brightness(0) saturate(100%) invert(38%) sepia(100%) saturate(300%) hue-rotate(165deg) brightness(98%) contrast(100%)', '&:hover': {filter: 'brightness(0) saturate(100%) invert(38%) sepia(100%) saturate(300%) hue-rotate(165deg) brightness(75%) contrast(100%)'}}} />
                    </Link>
                    <Link href={instagramUrl} target='_blank' rel='noopener noreferrer'>
                        <ImgElement src='/images/icons/instagram_nav_bar.svg' sx={{height: 25, transition: 'filter 0.2s', filter: 'brightness(0) saturate(100%) invert(38%) sepia(100%) saturate(300%) hue-rotate(165deg) brightness(98%) contrast(100%)', '&:hover': {filter: 'brightness(0) saturate(100%) invert(38%) sepia(100%) saturate(300%) hue-rotate(165deg) brightness(75%) contrast(100%)'}}} />
                    </Link>
                    <Link href={youtubeChannelUrl} target='_blank' rel='noopener noreferrer'>
                        <ImgElement src='/images/icons/youtube_nav_bar.svg' sx={{height: 25, transition: 'filter 0.2s', filter: 'brightness(0) saturate(100%) invert(38%) sepia(100%) saturate(300%) hue-rotate(165deg) brightness(98%) contrast(100%)', '&:hover': {filter: 'brightness(0) saturate(100%) invert(38%) sepia(100%) saturate(300%) hue-rotate(165deg) brightness(75%) contrast(100%)'}}} />
                    </Link>
                </Stack>
            </Stack>
        </>
    );

    const drawerPaperGlass = {
        background: '#ffffff',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        boxShadow: '2px 0 20px rgba(0,171,190,0.08)',
        borderRight: 0,
    };

    if (isMobile) {
        return (
            <Drawer
                variant='temporary'
                open={mobileOpen}
                onClose={closeDrawer}
                ModalProps={{ keepMounted: true }}
                sx={{
                    display: { xs: 'block', md: 'none' },
                    [`& .MuiDrawer-paper`]: { width: drawerWidth, maxWidth: 'calc(100vw - 32px)', boxSizing: 'border-box', top: 0, left: 0, ...drawerPaperGlass },
                }}
            >
                {drawerContent}
            </Drawer>
        );
    }

    return (
        <Drawer
            variant='permanent'
            sx={{
                display: { xs: 'none', md: 'block' },
                width: drawerWidth,
                flexShrink: 0,
                [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: 'border-box', top: 0, left: 0, ...drawerPaperGlass },
            }}
        >
            {drawerContent}
        </Drawer>
    );
}

function useMainNavigation() {
    const [nav, setNav] = React.useState<Navigation>([]);
    const [accountType, setAccountType] = React.useState<string | null>(null);
    const {t, i18n} = useTranslation();
    const [currentLanguage, setCurrentLanguage] = React.useState(i18n.language);
    const {session, status, permissionsSet} = usePermissions();
    const router = useRouter();

    React.useEffect(() => {
        const onLang = (lng: string) => setCurrentLanguage(lng);
        i18n.on('languageChanged', onLang);
        return () => i18n.off('languageChanged', onLang);
    }, [i18n]);

    React.useEffect(() => {
        if (status !== 'authenticated') return;
        Api.requestSession<{ accountType?: string }>({ command: 'profile/get_account' })
            .then(account => { setAccountType(account?.accountType ?? 'company'); })
            .catch(() => { setAccountType('company'); });
    }, [status]);

    React.useEffect(() => {
        if (accountType !== 'individual') return;
        try {
            if (localStorage.getItem('mudbase_first_registered') === '1') {
                localStorage.removeItem('mudbase_first_registered');
                router.push('/account');
            }
        } catch (_) {}
    }, [accountType]);

    React.useEffect(() => {
        if (accountType === null) return;
        const navigation: Navigation = [];
        const isIndividual = accountType === 'individual';

        // Check if user is superadmin based on admin-specific permissions
        const isSuperAdmin = session?.user && (
            permissionsSet?.has('ALL') ||
            permissionsSet?.has('USR_FCH_ALL') ||
            permissionsSet?.has('ACC_FCH')
        );

        // Superadmin sees old dashboard with system stats
        if (isSuperAdmin) {
            navigation.push({segment: 'monitoring', title: t('Monitoring'), icon: <DashboardIcon />});
        }
        // Regular users see widget builder
        else if (session?.user) {
            navigation.push({segment: 'dashboard-builder', title: t('Dashboard'), icon: <DashboardIcon />});
        }

        navigation.push({segment: 'schedule', title: t('Schedule'), icon: <CalendarMonthIcon />});
        navigation.push({segment: 'haymnadits', title: t('Haymnadits'), icon: <CorporateFareOutlinedIcon />});

        if (!isIndividual) {
            navigation.push({
                segment: 'catalog',
                title: t('Catalogs'),
                icon: <MenuBookIcon />,
            });
        }

        if (isSuperAdmin) {
            navigation.push({
                segment: 'personnel-bank',
                title: t('Personnel Bank'),
                icon: <WorkOutlinedIcon />,
                children: [
                    { segment: 'users', title: t('Users'), icon: <PeopleOutlinedIcon /> },
                ],
            });
            navigation.push({segment: 'shop', title: t('Shop'), icon: <StorefrontOutlinedIcon />});
        }

        if (session?.user && permissionsSet?.has('EST_USE')) {
            navigation.push({segment: 'estimates', title: t('Estimates'), icon: <StackedLineChartIcon />});
            navigation.push({
                segment: 'analysis',
                title: t('Analytics'),
                icon: <BarChartIcon />,
                children: [
                    {segment: 'structural', title: t('Structural'), icon: <AccountTreeIcon />},
                    {segment: 'comparative', title: t('Comparative'), icon: <CompareArrowsIcon />},
                    {segment: 'chronological', title: t('Chronological'), icon: <TimelineIcon />},
                    {segment: 'rentayin', title: t('Rentayin'), icon: <ReceiptLongOutlinedIcon />},
                    {segment: 'kutakayin', title: t('Kutakayin'), icon: <FunctionsIcon />},
                ],
            });
            navigation.push({segment: 'performance', title: t('Performance'), icon: <SpeedIcon />});
            navigation.push({segment: 'costing', title: t('Costing'), icon: <RequestQuoteOutlinedIcon />});
        }

        if (isSuperAdmin) {
            navigation.push({segment: 'admin-estimates', title: t('All Estimations'), icon: <StackedLineChartIcon />});
        }

        if (session?.user && permissionsSet?.has('USR_FCH')) {
            navigation.push({segment: 'users', title: t('Users'), icon: <PeopleOutlinedIcon />});
        }

        navigation.push({segment: 'account', title: isIndividual ? t('My Account') : t('My Company'), icon: <BusinessOutlinedIcon /> });

        if (session?.user && permissionsSet?.has('ACC_FCH')) {
            navigation.push({segment: 'accounts', title: t('Accounts'), icon: <SupervisorAccountOutlinedIcon />});
        }

        if (isSuperAdmin) {
            navigation.push({
                segment: 'settings',
                title: t('Settings'),
                icon: <SettingsOutlinedIcon />,
                children: [
                    { segment: 'packages', title: t('Packages'), icon: <Inventory2OutlinedIcon /> },
                    { segment: 'payments', title: t('Payments'), icon: <PaymentsOutlinedIcon /> },
                ],
            });
        } else if (session?.user) {
            navigation.push({ segment: 'settings/packages', title: t('Packages'), icon: <Inventory2OutlinedIcon /> });
        }

        if (Env.isDev) {
            navigation.push({kind: 'divider'});
            // navigation.push({segment: 'invites', title: t('Invites'), icon: <ContactMailIcon />});
            // navigation.push({segment: 'offers', title: t('Offers'), icon: <LocalOfferIcon />});
            navigation.push({segment: 'dev', title: 'Dev', icon: <DatasetIcon />});
        }

        setNav(navigation);
    }, [currentLanguage, session, permissionsSet, accountType]);

    return {nav};
}
