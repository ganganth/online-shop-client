import { useCallback, useEffect, useMemo, useState } from 'react';
import ItemCard from './ItemCard';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { useShop } from '../../context/ShopContext';
import { getErrorMessage } from '../../util/ApiClients';
import { toShopItem } from '../../util/productFormat';

const ShopDetail = ({ setSelectedItem, setIsSelectedItem }) => {
    const { product, productLoading, fetchProducts } = useShop();
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setError('');
        try {
            await fetchProducts({ activeOnly: true });
        } catch (err) {
            setError(getErrorMessage(err, 'Could not load the collection.'));
        }
    }, [fetchProducts]);

    useEffect(() => { load(); }, [load]);

    // The shared product list may also hold inactive items if an admin page loaded it.
    const items = useMemo(
        () => product.filter((p) => p.isActive).map(toShopItem),
        [product]
    );

    return (
        <Box
            sx={{
                width: '100%',
                px: { xs: 2, sm: 3, md: 5 },
                py: 4,
            }}
        >
            {error && (
                <Alert severity="error" sx={{ mb: 3 }} action={<Button color="inherit" size="small" onClick={load}>Retry</Button>}>
                    {error}
                </Alert>
            )}

            {!error && !productLoading && items.length === 0 && (
                <Typography variant="h6" color="text.secondary" sx={{ textAlign: 'center', py: 10 }}>
                    Our new collection is coming soon.
                </Typography>
            )}

            <Grid container spacing={{ xs: 2, sm: 3, md: 4 }}>
                {productLoading && items.length === 0
                    ? [0, 1, 2].map((i) => (
                        <Grid key={i} size={{ xs: 12, sm: 6, md: 6, lg: 4 }}>
                            <Box sx={{ py: 6, px: { xs: 2, md: 8 } }}>
                                <Skeleton variant="rounded" sx={{ maxWidth: 400, mx: 'auto' }} height={560} />
                            </Box>
                        </Grid>
                    ))
                    : items.map((item) => (
                        <Grid key={item.id} size={{ xs: 12, sm: 6, md: 6, lg: 4 }}>
                            <ItemCard
                                item={item}
                                setSelectedItem={setSelectedItem}
                                setIsSelectedItem={setIsSelectedItem}
                            />
                        </Grid>
                    ))}
            </Grid>
        </Box>
    );
};

export default ShopDetail;
