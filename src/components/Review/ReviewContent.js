import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Box,
    Button,
    Chip,
    IconButton,
    Paper,
    Rating,
    Skeleton,
    Switch,
    Tab,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TablePagination,
    TableRow,
    Tabs,
    Tooltip,
    Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import RefreshIcon from '@mui/icons-material/Refresh';
import { toast } from 'react-toastify';
import { useShop } from '../../context/ShopContext';
import { getErrorMessage } from '../../util/ApiClients';
import { BRAND_GOLD } from '../../util/productFormat';
import PageHeader from '../Admin/PageHeader';
import ConfirmDialog from '../Admin/ConfirmDialog';

const FILTERS = {
    all: () => true,
    pending: (r) => !r.isActive,
    visible: (r) => r.isActive,
};

const ReviewContent = () => {
    const { review: reviews, reviewLoading, fetchReviews, setReviewActive, deleteReview } = useShop();
    const [error, setError] = useState('');
    const [filter, setFilter] = useState('all');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [togglingId, setTogglingId] = useState(null);
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const load = useCallback(async () => {
        setError('');
        try {
            await fetchReviews();
        } catch (err) {
            setError(getErrorMessage(err, 'Failed to load reviews'));
        }
    }, [fetchReviews]);

    useEffect(() => { load(); }, [load]);

    const filtered = useMemo(() => reviews.filter(FILTERS[filter]), [reviews, filter]);
    const visible = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
    const pendingCount = reviews.filter(FILTERS.pending).length;

    const handleToggle = async (r) => {
        setTogglingId(r.id);
        try {
            await setReviewActive(r.id, !r.isActive);
            toast.success(r.isActive ? 'Review hidden' : 'Review approved');
        } catch (err) {
            toast.error(getErrorMessage(err, 'Failed to update review'));
        } finally {
            setTogglingId(null);
        }
    };

    const handleDelete = async () => {
        setDeleting(true);
        try {
            await deleteReview(toDelete.id);
            toast.success('Review deleted');
            setToDelete(null);
        } catch (err) {
            toast.error(getErrorMessage(err, 'Failed to delete review'));
        } finally {
            setDeleting(false);
        }
    };

    const showSkeleton = reviewLoading && reviews.length === 0;

    return (
        <Box>
            <PageHeader
                title="Reviews"
                subtitle="Approve customer reviews before they are shown publicly."
                action={
                    <Tooltip title="Refresh">
                        <span><IconButton onClick={load} disabled={reviewLoading}><RefreshIcon /></IconButton></span>
                    </Tooltip>
                }
            />

            {error && <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={load}>Retry</Button>}>{error}</Alert>}

            <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
                <Tabs
                    value={filter}
                    onChange={(_, v) => { setFilter(v); setPage(0); }}
                    sx={{ px: 2, borderBottom: '1px solid', borderColor: 'divider', '& .Mui-selected': { color: `${BRAND_GOLD} !important` }, '& .MuiTabs-indicator': { backgroundColor: BRAND_GOLD } }}
                >
                    <Tab value="all" label={`All (${reviews.length})`} />
                    <Tab value="pending" label={`Pending (${pendingCount})`} />
                    <Tab value="visible" label={`Visible (${reviews.length - pendingCount})`} />
                </Tabs>

                <TableContainer>
                    <Table sx={{ minWidth: 640 }}>
                        <TableHead sx={{ backgroundColor: '#faf8f3' }}>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 'bold', width: 70 }}>ID</TableCell>
                                <TableCell sx={{ fontWeight: 'bold', width: 150 }}>Rating</TableCell>
                                <TableCell sx={{ fontWeight: 'bold' }}>Review</TableCell>
                                <TableCell sx={{ fontWeight: 'bold', width: 190 }}>Status</TableCell>
                                <TableCell sx={{ fontWeight: 'bold', width: 80 }} align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {showSkeleton && [0, 1, 2].map((i) => (
                                <TableRow key={i}>{[0, 1, 2, 3, 4].map((c) => <TableCell key={c}><Skeleton /></TableCell>)}</TableRow>
                            ))}

                            {!showSkeleton && visible.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                                        <Typography color="text.secondary">No reviews to show.</Typography>
                                    </TableCell>
                                </TableRow>
                            )}

                            {!showSkeleton && visible.map((r) => (
                                <TableRow key={r.id} hover>
                                    <TableCell>{r.id}</TableCell>
                                    <TableCell><Rating value={Number(r.starCount) || 0} readOnly size="small" /></TableCell>
                                    <TableCell sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{r.description || '—'}</TableCell>
                                    <TableCell>
                                        <Tooltip title={r.isActive ? 'Click to hide' : 'Click to approve'}>
                                            <span>
                                                <Switch
                                                    size="small"
                                                    color="success"
                                                    checked={Boolean(r.isActive)}
                                                    disabled={togglingId === r.id}
                                                    onChange={() => handleToggle(r)}
                                                />
                                            </span>
                                        </Tooltip>
                                        <Chip
                                            size="small"
                                            variant="outlined"
                                            label={r.isActive ? 'Visible' : 'Pending'}
                                            color={r.isActive ? 'success' : 'warning'}
                                        />
                                    </TableCell>
                                    <TableCell align="right">
                                        <Tooltip title="Delete">
                                            <IconButton color="error" onClick={() => setToDelete(r)}><DeleteIcon /></IconButton>
                                        </Tooltip>
                                    </TableCell>
                                </TableRow>
                            ))}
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

            <ConfirmDialog
                open={Boolean(toDelete)}
                title="Delete review?"
                message="This review will be permanently deleted."
                loading={deleting}
                onConfirm={handleDelete}
                onClose={() => setToDelete(null)}
            />
        </Box>
    );
};

export default ReviewContent;
