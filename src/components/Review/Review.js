import { useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Rating from '@mui/material/Rating';
import CircularProgress from '@mui/material/CircularProgress';
import { toast } from 'react-toastify';
import { useShop } from '../../context/ShopContext';
import { getErrorMessage } from '../../util/ApiClients';

const Review = ({ setShowReview }) => {
    const { createReview } = useShop();
    const [rating, setRating] = useState(0);
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (!rating || !message.trim()) {
            return;
        }

        setSubmitting(true);
        try {
            await createReview({ starCount: rating, description: message.trim() });
            toast.success('Thank you for your review!');
            setRating(0);
            setMessage('');
            setShowReview?.(false);
        } catch (err) {
            toast.error(getErrorMessage(err, 'Could not submit your review'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Box
            sx={{
                width: '100%',
                px: { xs: 2, sm: 4, md: 6 },
                py: { xs: 1, sm: 2, md: 5 },
            }}
        >
            <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mb: 2 }}
            >
                How was your experience?
            </Typography>

            {/* Star Rating */}
            <Rating
                name="review-rating"
                value={rating}
                onChange={(_, newValue) => {
                    setRating(newValue);
                }}
                size="large"
                sx={{ mb: 3 }}
            />

            {/* Message */}
            <TextField
                fullWidth
                multiline
                rows={5}
                slotProps={{ htmlInput: { maxLength: 255 } }}
                helperText={`${message.length}/255`}
                label="Your Review"
                placeholder="Write your review here..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
            />

            {/* Submit */}
            <Button
                variant="contained"
                size="large"
                sx={{ mt: 3 }}
                onClick={handleSubmit}
                disabled={!rating || !message.trim() || submitting}
                startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : null}
            >
                {submitting ? 'Submitting...' : 'Submit Review'}
            </Button>
        </Box>
    );
};

export default Review;

