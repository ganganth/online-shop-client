import { useState } from 'react';
import {
    AppBar,
    Avatar,
    Box,
    Button,
    CssBaseline,
    Divider,
    Drawer,
    IconButton,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Toolbar,
    Tooltip,
    Typography,
    useMediaQuery,
    useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import RateReviewIcon from '@mui/icons-material/RateReview';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import LogoutIcon from '@mui/icons-material/Logout';
import StorefrontIcon from '@mui/icons-material/Storefront';
import { useLocation, useNavigate } from 'react-router-dom';
import { clearSession, getUser } from '../util/auth';
import { BRAND_DARK, BRAND_GOLD } from '../util/productFormat';
import { LOGIN_PATH } from './Admin/RequireAuth';

const drawerWidth = 250;

const adminMenuItems = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: <DashboardIcon /> },
    { label: 'Products', path: '/admin/products', icon: <ShoppingCartIcon /> },
    { label: 'Reviews', path: '/admin/reviews', icon: <RateReviewIcon /> },
    { label: 'Complains', path: '/admin/complains', icon: <ReportProblemIcon /> },
];

const AdminMainLayout = ({ children }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const theme = useTheme();
    const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
    const [desktopOpen, setDesktopOpen] = useState(true);
    const [mobileOpen, setMobileOpen] = useState(false);
    const user = getUser();

    const drawerOpen = isDesktop ? desktopOpen : mobileOpen;
    const currentPage = adminMenuItems.find((item) => location.pathname.startsWith(item.path));

    const handleDrawerToggle = () => {
        if (isDesktop) setDesktopOpen((prev) => !prev);
        else setMobileOpen((prev) => !prev);
    };

    const handleNavigation = (path) => {
        navigate(path);
        if (!isDesktop) setMobileOpen(false);
    };

    const handleLogout = () => {
        clearSession();
        navigate(LOGIN_PATH, { replace: true });
    };

    const drawerContent = (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: BRAND_DARK, color: '#fff' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 3 }}>
                <Avatar alt="RJ" src="/images/logo.png" sx={{ width: 72, height: 72, mb: 1 }} />
                <Typography variant="subtitle1" fontWeight="bold" sx={{ color: BRAND_GOLD, letterSpacing: 2 }}>
                    RJ ADMIN
                </Typography>
            </Box>

            <Divider sx={{ borderColor: 'rgba(255,255,255,0.12)' }} />

            <List sx={{ mt: 1, px: 1 }}>
                {adminMenuItems.map((item) => {
                    const active = location.pathname.startsWith(item.path);
                    return (
                        <ListItem key={item.label} disablePadding sx={{ mb: 0.5 }}>
                            <ListItemButton
                                selected={active}
                                onClick={() => handleNavigation(item.path)}
                                sx={{
                                    borderRadius: 2,
                                    color: active ? BRAND_DARK : 'rgba(255,255,255,0.85)',
                                    '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: BRAND_GOLD },
                                    '&:hover': { backgroundColor: 'rgba(187,143,8,0.18)' },
                                }}
                            >
                                <ListItemIcon sx={{ color: 'inherit', minWidth: 40 }}>{item.icon}</ListItemIcon>
                                <ListItemText primary={item.label} slotProps={{ primary: { fontWeight: active ? 'bold' : 500 } }} />
                            </ListItemButton>
                        </ListItem>
                    );
                })}
            </List>

            <Box sx={{ mt: 'auto' }}>
                <Divider sx={{ borderColor: 'rgba(255,255,255,0.12)' }} />
                {user?.email && (
                    <Typography variant="caption" sx={{ display: 'block', px: 3, pt: 2, color: 'rgba(255,255,255,0.6)', wordBreak: 'break-all' }}>
                        Signed in as {user.email}
                    </Typography>
                )}
                <List sx={{ px: 1 }}>
                    <ListItem disablePadding>
                        <ListItemButton onClick={handleLogout} sx={{ borderRadius: 2, color: 'rgba(255,255,255,0.85)' }}>
                            <ListItemIcon sx={{ color: 'inherit', minWidth: 40 }}><LogoutIcon /></ListItemIcon>
                            <ListItemText primary="Logout" />
                        </ListItemButton>
                    </ListItem>
                </List>
            </Box>
        </Box>
    );

    const shift = isDesktop && desktopOpen;
    const transition = (t) =>
        t.transitions.create(['width', 'margin'], {
            easing: t.transitions.easing.sharp,
            duration: t.transitions.duration.enteringScreen,
        });

    return (
        <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f6f5f2' }}>
            <CssBaseline />

            <AppBar
                position="fixed"
                elevation={0}
                sx={{
                    backgroundColor: '#fff',
                    color: BRAND_DARK,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    width: shift ? `calc(100% - ${drawerWidth}px)` : '100%',
                    ml: shift ? `${drawerWidth}px` : 0,
                    transition,
                }}
            >
                <Toolbar sx={{ gap: 1 }}>
                    <IconButton color="inherit" edge="start" onClick={handleDrawerToggle} aria-label="Toggle menu">
                        <MenuIcon />
                    </IconButton>
                    <Typography variant="h6" fontWeight="bold" noWrap sx={{ flexGrow: 1 }}>
                        {currentPage?.label || 'Admin'}
                    </Typography>
                    {isDesktop ? (
                        <Button
                            startIcon={<StorefrontIcon />}
                            onClick={() => navigate('/shop')}
                            sx={{ color: BRAND_DARK, fontWeight: 'bold', textTransform: 'none' }}
                        >
                            View shop
                        </Button>
                    ) : (
                        <Tooltip title="View shop">
                            <IconButton color="inherit" onClick={() => navigate('/shop')}>
                                <StorefrontIcon />
                            </IconButton>
                        </Tooltip>
                    )}
                </Toolbar>
            </AppBar>

            <Drawer
                variant={isDesktop ? 'persistent' : 'temporary'}
                open={drawerOpen}
                onClose={() => setMobileOpen(false)}
                ModalProps={{ keepMounted: true }}
                sx={{
                    width: shift ? drawerWidth : 0,
                    flexShrink: 0,
                    transition,
                    '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box', border: 'none' },
                }}
            >
                {drawerContent}
            </Drawer>

            <Box
                component="main"
                sx={{
                    flexGrow: 1,
                    minWidth: 0,
                    width: shift ? `calc(100% - ${drawerWidth}px)` : '100%',
                    p: { xs: 2, sm: 3 },
                    transition,
                }}
            >
                <Toolbar />
                {children}
            </Box>
        </Box>
    );
};

export default AdminMainLayout;
