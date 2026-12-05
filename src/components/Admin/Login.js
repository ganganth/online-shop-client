import { useState } from 'react';
import {
    Alert,
    Avatar,
    Box,
    Button,
    Card,
    CardContent,
    CircularProgress,
    IconButton,
    InputAdornment,
    TextField,
    Typography,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import apiClient, { getErrorMessage } from '../../util/ApiClients';
import { isAuthenticated, saveSession } from '../../util/auth';
import { BRAND_DARK, BRAND_GOLD } from '../../util/productFormat';

const Login = () => {
    const [showPassword, setShowPassword] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = location.state?.from || '/admin/dashboard';

    if (isAuthenticated()) {
        return <Navigate to={redirectTo} replace />;
    }

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setSubmitting(true);

        try {
            const { data } = await apiClient.post('api/signinuser', { email: email.trim(), password });
            saveSession(data.token, data.user);
            navigate(redirectTo, { replace: true });
        } catch (err) {
            setError(getErrorMessage(err, 'Unable to sign in. Please try again.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Box
            sx={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                px: 2,
                py: 4,
                background: `linear-gradient(135deg, ${BRAND_DARK} 0%, #2b2414 100%)`,
            }}
        >
            <Card sx={{ width: '100%', maxWidth: 440, borderRadius: 4, boxShadow: 10 }}>
                <CardContent sx={{ p: { xs: 3, sm: 5 } }}>
                    <Box component="form" onSubmit={handleSubmit} noValidate={false}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 3 }}>
                            <Avatar alt="RJ" src="/images/logo.png" sx={{ width: 72, height: 72, mb: 2 }} />
                            <Typography variant="h5" fontWeight="bold">
                                Admin Login
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                Sign in to manage the RJ store.
                            </Typography>
                        </Box>

                        {error && (
                            <Alert severity="error" sx={{ mb: 2 }}>
                                {error}
                            </Alert>
                        )}

                        <TextField
                            fullWidth
                            label="Email"
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            required
                            autoFocus
                            autoComplete="email"
                            sx={{ mb: 2.5 }}
                        />

                        <TextField
                            fullWidth
                            label="Password"
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            required
                            autoComplete="current-password"
                            slotProps={{
                                input: {
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton
                                                type="button"
                                                onClick={() => setShowPassword((previous) => !previous)}
                                                edge="end"
                                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                            >
                                                {showPassword ? <VisibilityOff /> : <Visibility />}
                                            </IconButton>
                                        </InputAdornment>
                                    ),
                                },
                            }}
                            sx={{ mb: 3 }}
                        />

                        <Button
                            fullWidth
                            type="submit"
                            variant="contained"
                            size="large"
                            disabled={submitting}
                            startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : null}
                            sx={{
                                py: 1.5,
                                borderRadius: 2,
                                textTransform: 'none',
                                fontSize: '1rem',
                                fontWeight: 'bold',
                                backgroundColor: BRAND_GOLD,
                                color: BRAND_DARK,
                                '&:hover': { backgroundColor: '#a37c06' },
                            }}
                        >
                            {submitting ? 'Signing in...' : 'Login'}
                        </Button>
                    </Box>
                </CardContent>
            </Card>
        </Box>
    );
};

export default Login;
