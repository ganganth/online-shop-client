import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Box,
    Button,
    IconButton,
    InputAdornment,
    Link,
    Paper,
    Skeleton,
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
import DeleteIcon from '@mui/icons-material/Delete';
import ReplyIcon from '@mui/icons-material/Reply';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import { toast } from 'react-toastify';
import { useShop } from '../../context/ShopContext';
import { getErrorMessage } from '../../util/ApiClients';
import { BRAND_GOLD } from '../../util/productFormat';
import PageHeader from '../Admin/PageHeader';
import ConfirmDialog from '../Admin/ConfirmDialog';

const ComplainContent = () => {
    const { complain: complains, complainLoading, fetchComplains, deleteComplain } = useShop();
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const load = useCallback(async () => {
        setError('');
        try {
            await fetchComplains();
        } catch (err) {
            setError(getErrorMessage(err, 'Failed to load complains'));
        }
    }, [fetchComplains]);

    useEffect(() => { load(); }, [load]);

    const filtered = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return complains;
        return complains.filter((c) =>
            [c.userEmail, c.description].some((v) => v && v.toLowerCase().includes(term))
        );
    }, [complains, search]);

    const visible = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

    const handleDelete = async () => {
        setDeleting(true);
        try {
            await deleteComplain(toDelete.id);
            toast.success('Complain deleted');
            setToDelete(null);
        } catch (err) {
            toast.error(getErrorMessage(err, 'Failed to delete complain'));
        } finally {
            setDeleting(false);
        }
    };

    const showSkeleton = complainLoading && complains.length === 0;

    return (
        <Box>
            <PageHeader
                title="Complains"
                subtitle="Messages and issues reported by customers."
                action={
                    <Tooltip title="Refresh">
                        <span><IconButton onClick={load} disabled={complainLoading}><RefreshIcon /></IconButton></span>
                    </Tooltip>
                }
            />

            {error && <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={load}>Retry</Button>}>{error}</Alert>}

            <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
                <Box sx={{ p: 2 }}>
                    <TextField
                        size="small"
                        placeholder="Search by email or message"
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                        sx={{ width: { xs: '100%', sm: 360 } }}
                        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }}
                    />
                </Box>

                <TableContainer>
                    <Table sx={{ minWidth: 600 }}>
                        <TableHead sx={{ backgroundColor: '#faf8f3' }}>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 'bold', width: 70 }}>ID</TableCell>
                                <TableCell sx={{ fontWeight: 'bold', width: 260 }}>Customer email</TableCell>
                                <TableCell sx={{ fontWeight: 'bold' }}>Complain</TableCell>
                                <TableCell sx={{ fontWeight: 'bold', width: 110 }} align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {showSkeleton && [0, 1, 2].map((i) => (
                                <TableRow key={i}>{[0, 1, 2, 3].map((c) => <TableCell key={c}><Skeleton /></TableCell>)}</TableRow>
                            ))}

                            {!showSkeleton && visible.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={4} align="center" sx={{ py: 6 }}>
                                        <Typography color="text.secondary">
                                            {search ? 'No complains match your search.' : 'No complains received.'}
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            )}

                            {!showSkeleton && visible.map((c) => (
                                <TableRow key={c.id} hover>
                                    <TableCell>{c.id}</TableCell>
                                    <TableCell sx={{ wordBreak: 'break-all' }}>
                                        {c.userEmail ? (
                                            <Link href={`mailto:${c.userEmail}`} underline="hover" sx={{ color: BRAND_GOLD }}>{c.userEmail}</Link>
                                        ) : (
                                            <Typography variant="body2" color="text.secondary">Anonymous</Typography>
                                        )}
                                    </TableCell>
                                    <TableCell sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{c.description || '—'}</TableCell>
                                    <TableCell align="right">
                                        {c.userEmail && (
                                            <Tooltip title="Reply by email">
                                                <IconButton component="a" href={`mailto:${c.userEmail}?subject=${encodeURIComponent('Re: your message to RJ')}`}>
                                                    <ReplyIcon />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                        <Tooltip title="Delete">
                                            <IconButton color="error" onClick={() => setToDelete(c)}><DeleteIcon /></IconButton>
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
                title="Delete complain?"
                message="This complain will be permanently deleted."
                loading={deleting}
                onConfirm={handleDelete}
                onClose={() => setToDelete(null)}
            />
        </Box>
    );
};

export default ComplainContent;
