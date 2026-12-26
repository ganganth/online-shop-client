import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Avatar,
    AvatarGroup,
    Box,
    Button,
    Chip,
    IconButton,
    InputAdornment,
    Paper,
    Skeleton,
    Switch,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TablePagination,
    TableRow,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import { toast } from 'react-toastify';
import { useShop } from '../../context/ShopContext';
import { getErrorMessage } from '../../util/ApiClients';
import useImageStorage from '../../hooks/useImageStorage';
import { BRAND_DARK, BRAND_GOLD, formatPrice, formatReference, getImageUrls } from '../../util/productFormat';
import PageHeader from '../Admin/PageHeader';
import ConfirmDialog from '../Admin/ConfirmDialog';
import ProductFormDialog from './ProductFormDialog';

const ProductContent = () => {
    const { product: products, productLoading, fetchProducts, createProduct, updateProduct, deleteProduct } = useShop();
    const { deleteImages } = useImageStorage();

    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [togglingId, setTogglingId] = useState(null);

    const load = useCallback(async () => {
        setError('');
        try {
            await fetchProducts();
        } catch (err) {
            setError(getErrorMessage(err, 'Failed to load products'));
        }
    }, [fetchProducts]);

    useEffect(() => { load(); }, [load]);

    const filtered = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return products;
        return products.filter((p) =>
            [p.name, p.description, formatReference(p.id)].some((v) => v && v.toLowerCase().includes(term))
        );
    }, [products, search]);

    const visible = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

    const openCreate = () => { setEditing(null); setFormOpen(true); };
    const openEdit = (p) => { setEditing(p); setFormOpen(true); };

    const handleSubmit = async (data) => {
        if (editing) {
            await updateProduct(editing.id, data);
            toast.success('Product updated');
        } else {
            await createProduct(data);
            toast.success('Product created');
        }
    };

    const handleToggleActive = async (p) => {
        setTogglingId(p.id);
        try {
            await updateProduct(p.id, { isActive: !p.isActive });
            toast.success(p.isActive ? 'Product hidden from shop' : 'Product visible in shop');
        } catch (err) {
            toast.error(getErrorMessage(err, 'Failed to update product'));
        } finally {
            setTogglingId(null);
        }
    };

    const handleDelete = async () => {
        setDeleting(true);
        try {
            const imageUrls = getImageUrls(toDelete);
            await deleteProduct(toDelete.id);
            deleteImages(imageUrls);
            toast.success('Product deleted');
            setToDelete(null);
        } catch (err) {
            toast.error(getErrorMessage(err, 'Failed to delete product'));
        } finally {
            setDeleting(false);
        }
    };

    const showSkeleton = productLoading && products.length === 0;

    return (
        <Box>
            <PageHeader
                title="Products"
                subtitle="Manage the items shown in your shop."
                action={
                    <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title="Refresh">
                            <span>
                                <IconButton onClick={load} disabled={productLoading}><RefreshIcon /></IconButton>
                            </span>
                        </Tooltip>
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={openCreate}
                            sx={{ backgroundColor: BRAND_GOLD, color: BRAND_DARK, fontWeight: 'bold', '&:hover': { backgroundColor: '#a37c06' } }}
                        >
                            Add product
                        </Button>
                    </Box>
                }
            />

            {error && <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={load}>Retry</Button>}>{error}</Alert>}

            <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
                <Box sx={{ p: 2 }}>
                    <TextField
                        size="small"
                        placeholder="Search by name, description or reference"
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                        sx={{ width: { xs: '100%', sm: 360 } }}
                        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }}
                    />
                </Box>

                <TableContainer>
                    <Table sx={{ minWidth: 760 }}>
                        <TableHead sx={{ backgroundColor: '#faf8f3' }}>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 'bold' }}>Product</TableCell>
                                <TableCell sx={{ fontWeight: 'bold' }}>Reference</TableCell>
                                <TableCell sx={{ fontWeight: 'bold' }} align="right">Price</TableCell>
                                <TableCell sx={{ fontWeight: 'bold' }} align="right">Quantity</TableCell>
                                <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                                <TableCell sx={{ fontWeight: 'bold' }} align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>

                        <TableBody>
                            {showSkeleton && [0, 1, 2, 3].map((i) => (
                                <TableRow key={i}>
                                    {[0, 1, 2, 3, 4, 5].map((c) => <TableCell key={c}><Skeleton /></TableCell>)}
                                </TableRow>
                            ))}

                            {!showSkeleton && visible.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                                        <Typography color="text.secondary">
                                            {search ? 'No products match your search.' : 'No products yet. Click "Add product" to create one.'}
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            )}

                            {!showSkeleton && visible.map((p) => {
                                const images = getImageUrls(p);
                                return (
                                    <TableRow key={p.id} hover>
                                        <TableCell>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                {images.length ? (
                                                    <AvatarGroup max={3} sx={{ '& .MuiAvatar-root': { width: 40, height: 40 } }}>
                                                        {images.map((url) => <Avatar key={url} src={url} variant="rounded" />)}
                                                    </AvatarGroup>
                                                ) : (
                                                    <Avatar variant="rounded" sx={{ width: 40, height: 40 }}>{p.name?.[0]}</Avatar>
                                                )}
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Typography fontWeight="bold" noWrap sx={{ maxWidth: 260 }}>{p.name}</Typography>
                                                    <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 260 }}>
                                                        {p.description || '—'}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        </TableCell>
                                        <TableCell sx={{ color: BRAND_GOLD, fontWeight: 500 }}>{formatReference(p.id)}</TableCell>
                                        <TableCell align="right">{formatPrice(p.price)}</TableCell>
                                        <TableCell align="right">
                                            {p.quantity ?? '—'}
                                            {p.quantity === 0 && <Chip label="Out" size="small" color="error" variant="outlined" sx={{ ml: 1 }} />}
                                        </TableCell>
                                        <TableCell>
                                            <Tooltip title={p.isActive ? 'Visible in shop (click to hide)' : 'Hidden (click to show)'}>
                                                <span>
                                                    <Switch
                                                        size="small"
                                                        color="success"
                                                        checked={Boolean(p.isActive)}
                                                        disabled={togglingId === p.id}
                                                        onChange={() => handleToggleActive(p)}
                                                    />
                                                </span>
                                            </Tooltip>
                                            <Chip
                                                size="small"
                                                label={p.isActive ? 'Active' : 'Inactive'}
                                                color={p.isActive ? 'success' : 'default'}
                                                variant="outlined"
                                            />
                                        </TableCell>
                                        <TableCell align="right">
                                            <Tooltip title="Edit">
                                                <IconButton onClick={() => openEdit(p)}><EditIcon /></IconButton>
                                            </Tooltip>
                                            <Tooltip title="Delete">
                                                <IconButton color="error" onClick={() => setToDelete(p)}><DeleteIcon /></IconButton>
                                            </Tooltip>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </TableContainer>

                <TablePagination
                    component="div"
                    count={filtered.length}
                    page={page}
                    onPageChange={(_, next) => setPage(next)}
                    rowsPerPage={rowsPerPage}
                    onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
                    rowsPerPageOptions={[5, 10, 25]}
                />
            </Paper>

            <ProductFormDialog
                open={formOpen}
                product={editing}
                onClose={() => setFormOpen(false)}
                onSubmit={handleSubmit}
            />

            <ConfirmDialog
                open={Boolean(toDelete)}
                title="Delete product?"
                message={toDelete ? `"${toDelete.name}" and its images will be permanently deleted.` : ''}
                loading={deleting}
                onConfirm={handleDelete}
                onClose={() => setToDelete(null)}
            />
        </Box>
    );
};

export default ProductContent;
