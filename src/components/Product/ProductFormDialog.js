import { useEffect, useRef, useState } from 'react';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControlLabel,
    Grid,
    IconButton,
    InputAdornment,
    LinearProgress,
    Switch,
    TextField,
    Tooltip,
    Typography,
    useMediaQuery,
    useTheme,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import StarIcon from '@mui/icons-material/Star';
import useFirestorage, { MAX_IMAGE_SIZE_MB, validateImageFile } from '../../hooks/useFirestorage';
import { isFirebaseConfigured } from '../../config/firebase';
import { BRAND_DARK, BRAND_GOLD, getImageUrls } from '../../util/productFormat';

const MAX_IMAGES = 6;
const emptyForm = { name: '', description: '', price: '', quantity: '', isActive: true };

/**
 * images: [{ key, url, file? }]
 *  - existing images have only `url` (Firebase download URL already saved in the DB)
 *  - new images have `file` + a local preview `url`; they are uploaded to Firebase on save
 */
const ProductFormDialog = ({ open, product, onClose, onSubmit }) => {
    const theme = useTheme();
    const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
    const { uploadImages, deleteImages, isUploading, progress } = useFirestorage();
    const fileInputRef = useRef(null);

    const [form, setForm] = useState(emptyForm);
    const [images, setImages] = useState([]);
    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState('');
    const [saving, setSaving] = useState(false);

    const isEdit = Boolean(product);
    const busy = saving || isUploading;

    useEffect(() => {
        if (!open) return;
        setForm(product ? {
            name: product.name || '',
            description: product.description || '',
            price: product.price ?? '',
            quantity: product.quantity ?? '',
            isActive: product.isActive !== false,
        } : emptyForm);
        setImages(getImageUrls(product).map((url) => ({ key: url, url })));
        setErrors({});
        setSubmitError('');
    }, [open, product]);

    // Free local preview URLs when the dialog closes or unmounts.
    const previewUrlsRef = useRef([]);
    useEffect(() => {
        const revokeAll = () => {
            previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
            previewUrlsRef.current = [];
        };
        if (!open) revokeAll();
        return undefined;
    }, [open]);
    useEffect(() => () => previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url)), []);

    const setField = (field) => (event) => {
        const value = field === 'isActive' ? event.target.checked : event.target.value;
        setForm((prev) => ({ ...prev, [field]: value }));
        setErrors((prev) => ({ ...prev, [field]: undefined }));
    };

    const handleFiles = (event) => {
        const files = Array.from(event.target.files || []);
        event.target.value = '';
        const problems = [];
        const accepted = [];

        files.forEach((file) => {
            const problem = validateImageFile(file);
            if (problem) problems.push(problem);
            else accepted.push(file);
        });

        const room = MAX_IMAGES - images.length;
        if (accepted.length > room) problems.push(`You can add up to ${MAX_IMAGES} images per product.`);

        const added = accepted.slice(0, Math.max(room, 0)).map((file) => {
            const url = URL.createObjectURL(file);
            previewUrlsRef.current.push(url);
            return { key: `${file.name}-${file.size}-${Math.random()}`, url, file };
        });

        setImages((prev) => [...prev, ...added]);
        setSubmitError(problems.join(' '));
    };

    const removeImage = (key) => setImages((prev) => prev.filter((img) => img.key !== key));

    const makeCover = (key) =>
        setImages((prev) => {
            const target = prev.find((img) => img.key === key);
            return [target, ...prev.filter((img) => img.key !== key)];
        });

    const validate = () => {
        const next = {};
        if (!form.name.trim()) next.name = 'Name is required';
        else if (form.name.trim().length > 255) next.name = 'Max 255 characters';
        if (form.description.length > 255) next.description = 'Max 255 characters';
        if (form.price === '' || Number(form.price) < 0 || Number.isNaN(Number(form.price))) next.price = 'Enter a valid price';
        if (form.quantity !== '' && (!Number.isInteger(Number(form.quantity)) || Number(form.quantity) < 0)) next.quantity = 'Enter a whole number';
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!validate()) return;

        setSaving(true);
        setSubmitError('');
        let uploadedUrls = [];

        try {
            // 1. Upload new files to Firebase Storage.
            const newFiles = images.filter((img) => img.file).map((img) => img.file);
            uploadedUrls = await uploadImages(newFiles, 'products');

            // 2. Build the final ordered list of URLs (only links go to the DB).
            let uploadIndex = 0;
            const imageUrls = images.map((img) => (img.file ? uploadedUrls[uploadIndex++] : img.url));

            // 3. Save product + image links.
            await onSubmit({
                name: form.name.trim(),
                description: form.description.trim(),
                price: Number(form.price),
                quantity: form.quantity === '' ? null : Number(form.quantity),
                isActive: form.isActive,
                imageUrls,
            });

            // 4. Remove images that were taken off the product from Firebase.
            const removed = getImageUrls(product).filter((url) => !imageUrls.includes(url));
            if (removed.length) deleteImages(removed);

            onClose();
        } catch (err) {
            // Don't leave orphan uploads behind if saving the product failed.
            if (uploadedUrls.length) deleteImages(uploadedUrls);
            setSubmitError(err?.response?.data?.message || err?.message || 'Failed to save product');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="md" fullScreen={fullScreen}>
            <Box component="form" onSubmit={handleSubmit} noValidate>
                <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 'bold' }}>
                    {isEdit ? 'Edit product' : 'Add product'}
                    <IconButton onClick={onClose} disabled={busy} aria-label="Close">
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>

                <DialogContent dividers>
                    {submitError && <Alert severity="error" sx={{ mb: 2 }}>{submitError}</Alert>}

                    <Grid container spacing={2}>
                        <Grid size={{ xs: 12, md: 8 }}>
                            <TextField
                                fullWidth label="Product name" value={form.name} onChange={setField('name')}
                                error={Boolean(errors.name)} helperText={errors.name} required autoFocus
                                slotProps={{ htmlInput: { maxLength: 255 } }}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, md: 4 }} sx={{ display: 'flex', alignItems: 'center' }}>
                            <FormControlLabel
                                control={<Switch checked={form.isActive} onChange={setField('isActive')} color="success" />}
                                label={form.isActive ? 'Visible in shop' : 'Hidden from shop'}
                            />
                        </Grid>
                        <Grid size={{ xs: 6 }}>
                            <TextField
                                fullWidth label="Price" type="number" value={form.price} onChange={setField('price')}
                                error={Boolean(errors.price)} helperText={errors.price} required
                                slotProps={{
                                    input: { startAdornment: <InputAdornment position="start">$</InputAdornment> },
                                    htmlInput: { min: 0, step: '0.01' },
                                }}
                            />
                        </Grid>
                        <Grid size={{ xs: 6 }}>
                            <TextField
                                fullWidth label="Quantity" type="number" value={form.quantity} onChange={setField('quantity')}
                                error={Boolean(errors.quantity)} helperText={errors.quantity}
                                slotProps={{ htmlInput: { min: 0, step: 1 } }}
                            />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                            <TextField
                                fullWidth multiline minRows={3} label="Description" value={form.description}
                                onChange={setField('description')} error={Boolean(errors.description)}
                                helperText={errors.description || `${form.description.length}/255`}
                                slotProps={{ htmlInput: { maxLength: 255 } }}
                            />
                        </Grid>

                        <Grid size={{ xs: 12 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                                <Typography fontWeight="bold">
                                    Images <Typography component="span" variant="body2" color="text.secondary">({images.length}/{MAX_IMAGES})</Typography>
                                </Typography>
                                <Button
                                    variant="outlined"
                                    startIcon={<CloudUploadIcon />}
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={busy || images.length >= MAX_IMAGES || !isFirebaseConfigured}
                                    sx={{ color: BRAND_GOLD, borderColor: BRAND_GOLD, textTransform: 'none' }}
                                >
                                    Add images
                                </Button>
                                <input ref={fileInputRef} type="file" accept="image/*" multiple hidden onChange={handleFiles} />
                            </Box>

                            {!isFirebaseConfigured && (
                                <Alert severity="warning" sx={{ mb: 1 }}>
                                    Image upload is disabled: Firebase settings are missing in .env.
                                </Alert>
                            )}

                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                                JPG, PNG, WEBP or GIF up to {MAX_IMAGE_SIZE_MB}MB. Images are stored in Firebase; the first image is the cover.
                            </Typography>

                            {images.length === 0 ? (
                                <Box
                                    onClick={() => isFirebaseConfigured && !busy && fileInputRef.current?.click()}
                                    sx={{
                                        border: '2px dashed', borderColor: 'divider', borderRadius: 2, py: 5,
                                        textAlign: 'center', color: 'text.secondary', cursor: isFirebaseConfigured ? 'pointer' : 'default',
                                    }}
                                >
                                    <CloudUploadIcon sx={{ fontSize: 40, mb: 1 }} />
                                    <Typography variant="body2">No images yet. Click to add some.</Typography>
                                </Box>
                            ) : (
                                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 1.5 }}>
                                    {images.map((img, index) => (
                                        <Box
                                            key={img.key}
                                            sx={{
                                                position: 'relative', borderRadius: 2, overflow: 'hidden', aspectRatio: '3 / 4',
                                                border: index === 0 ? `3px solid ${BRAND_GOLD}` : '1px solid', borderColor: index === 0 ? BRAND_GOLD : 'divider',
                                            }}
                                        >
                                            <Box component="img" src={img.url} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                                            {index === 0 && (
                                                <Box sx={{ position: 'absolute', left: 0, bottom: 0, right: 0, py: 0.25, textAlign: 'center', fontSize: 12, fontWeight: 'bold', backgroundColor: BRAND_GOLD, color: BRAND_DARK }}>
                                                    Cover
                                                </Box>
                                            )}
                                            {img.file && (
                                                <Box sx={{ position: 'absolute', left: 6, top: 6, px: 0.75, borderRadius: 1, fontSize: 11, backgroundColor: 'rgba(0,0,0,0.6)', color: '#fff' }}>
                                                    New
                                                </Box>
                                            )}
                                            <Box sx={{ position: 'absolute', right: 4, top: 4, display: 'flex', gap: 0.5 }}>
                                                {index !== 0 && (
                                                    <Tooltip title="Make cover">
                                                        <IconButton size="small" onClick={() => makeCover(img.key)} disabled={busy} sx={{ backgroundColor: 'rgba(255,255,255,0.9)', '&:hover': { backgroundColor: '#fff' } }}>
                                                            <StarIcon fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                                <Tooltip title="Remove">
                                                    <IconButton size="small" onClick={() => removeImage(img.key)} disabled={busy} sx={{ backgroundColor: 'rgba(255,255,255,0.9)', '&:hover': { backgroundColor: '#fff' } }}>
                                                        <CloseIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </Box>
                                        </Box>
                                    ))}
                                </Box>
                            )}

                            {isUploading && (
                                <Box sx={{ mt: 2 }}>
                                    <Typography variant="caption" color="text.secondary">Uploading images... {progress}%</Typography>
                                    <LinearProgress variant="determinate" value={progress} sx={{ mt: 0.5, '& .MuiLinearProgress-bar': { backgroundColor: BRAND_GOLD } }} />
                                </Box>
                            )}
                        </Grid>
                    </Grid>
                </DialogContent>

                <DialogActions sx={{ px: 3, py: 2 }}>
                    <Button onClick={onClose} disabled={busy} color="inherit">Cancel</Button>
                    <Button
                        type="submit"
                        variant="contained"
                        disabled={busy}
                        startIcon={busy ? <CircularProgress size={16} color="inherit" /> : null}
                        sx={{ backgroundColor: BRAND_GOLD, color: BRAND_DARK, fontWeight: 'bold', '&:hover': { backgroundColor: '#a37c06' } }}
                    >
                        {isUploading ? 'Uploading...' : saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create product'}
                    </Button>
                </DialogActions>
            </Box>
        </Dialog>
    );
};

export default ProductFormDialog;
