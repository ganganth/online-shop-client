import { useEffect, useState } from 'react';
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    Grid,
    List,
    ListItem,
    ListItemText,
    Rating,
    Skeleton,
    Typography,
} from '@mui/material';
import InventoryIcon from '@mui/icons-material/Inventory2';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RateReviewIcon from '@mui/icons-material/RateReview';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import { useNavigate } from 'react-router-dom';
import { useShop } from '../../context/ShopContext';
import { getErrorMessage } from '../../util/ApiClients';
import { BRAND_GOLD } from '../../util/productFormat';
import PageHeader from './PageHeader';

const StatCard = ({ label, value, icon, hint, loading, onClick }) => (
    <Card
        onClick={onClick}
        sx={{
            height: '100%',
            borderRadius: 3,
            cursor: onClick ? 'pointer' : 'default',
            transition: 'box-shadow .2s',
            '&:hover': onClick ? { boxShadow: 6 } : undefined,
        }}
    >
        <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box
                sx={{
                    width: 52,
                    height: 52,
                    borderRadius: 2,
                    display: 'grid',
                    placeItems: 'center',
                    backgroundColor: 'rgba(187,143,8,0.12)',
                    color: BRAND_GOLD,
                    flexShrink: 0,
                }}
            >
                {icon}
            </Box>
            <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" color="text.secondary">{label}</Typography>
                {loading ? (
                    <Skeleton width={48} height={36} />
                ) : (
                    <Typography variant="h5" fontWeight="bold">{value}</Typography>
                )}
                {hint && !loading && (
                    <Typography variant="caption" color="text.secondary">{hint}</Typography>
                )}
            </Box>
        </CardContent>
    </Card>
);

const RecentCard = ({ title, onViewAll, children, empty, loading }) => (
    <Card sx={{ borderRadius: 3, height: '100%' }}>
        <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="h6" fontWeight="bold">{title}</Typography>
                <Button size="small" onClick={onViewAll} sx={{ color: BRAND_GOLD, textTransform: 'none' }}>
                    View all
                </Button>
            </Box>
            {loading ? (
                [0, 1, 2].map((i) => <Skeleton key={i} height={48} />)
            ) : empty ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                    Nothing here yet.
                </Typography>
            ) : (
                children
            )}
        </CardContent>
    </Card>
);

const DashBoardContent = () => {
    const navigate = useNavigate();
    const { product, review, complain, fetchProducts, fetchReviews, fetchComplains } = useShop();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        Promise.all([fetchProducts(), fetchReviews(), fetchComplains()])
            .catch((err) => !cancelled && setError(getErrorMessage(err, 'Failed to load dashboard data')))
            .finally(() => !cancelled && setLoading(false));
        return () => { cancelled = true; };
    }, [fetchProducts, fetchReviews, fetchComplains]);

    const activeProducts = product.filter((p) => p.isActive).length;
    const totalStock = product.reduce((sum, p) => sum + (Number(p.quantity) || 0), 0);
    const pendingReviews = review.filter((r) => !r.isActive).length;
    const averageRating = review.length
        ? (review.reduce((sum, r) => sum + (Number(r.starCount) || 0), 0) / review.length).toFixed(1)
        : '—';

    return (
        <Box>
            <PageHeader title="Dashboard" subtitle="An overview of your store." />

            {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

            <Grid container spacing={2.5} sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <StatCard label="Products" value={product.length} hint={`${totalStock} items in stock`} icon={<InventoryIcon />} loading={loading} onClick={() => navigate('/admin/products')} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <StatCard label="Active products" value={activeProducts} hint={`${product.length - activeProducts} hidden from shop`} icon={<CheckCircleIcon />} loading={loading} onClick={() => navigate('/admin/products')} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <StatCard label="Reviews" value={review.length} hint={`${pendingReviews} awaiting approval · avg ${averageRating}★`} icon={<RateReviewIcon />} loading={loading} onClick={() => navigate('/admin/reviews')} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <StatCard label="Complains" value={complain.length} icon={<ReportProblemIcon />} loading={loading} onClick={() => navigate('/admin/complains')} />
                </Grid>
            </Grid>

            <Grid container spacing={2.5}>
                <Grid size={{ xs: 12, md: 6 }}>
                    <RecentCard title="Latest reviews" onViewAll={() => navigate('/admin/reviews')} loading={loading} empty={!review.length}>
                        <List disablePadding>
                            {review.slice(0, 5).map((r) => (
                                <ListItem key={r.id} divider disableGutters
                                    secondaryAction={
                                        <Chip size="small" label={r.isActive ? 'Visible' : 'Pending'} color={r.isActive ? 'success' : 'warning'} variant="outlined" />
                                    }
                                >
                                    <ListItemText
                                        primary={<Rating value={Number(r.starCount) || 0} readOnly size="small" />}
                                        secondary={r.description}
                                        slotProps={{ secondary: { noWrap: true, sx: { pr: 10 } } }}
                                    />
                                </ListItem>
                            ))}
                        </List>
                    </RecentCard>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                    <RecentCard title="Latest complains" onViewAll={() => navigate('/admin/complains')} loading={loading} empty={!complain.length}>
                        <List disablePadding>
                            {complain.slice(0, 5).map((c) => (
                                <ListItem key={c.id} divider disableGutters>
                                    <ListItemText
                                        primary={c.userEmail || 'Anonymous'}
                                        secondary={c.description}
                                        slotProps={{ secondary: { noWrap: true } }}
                                    />
                                </ListItem>
                            ))}
                        </List>
                    </RecentCard>
                </Grid>
            </Grid>
        </Box>
    );
};

export default DashBoardContent;
