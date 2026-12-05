import { Box, Typography } from '@mui/material';

const PageHeader = ({ title, subtitle, action }) => (
    <Box
        sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            gap: 2,
            mb: 3,
        }}
    >
        <Box>
            <Typography variant="h4" fontWeight="bold" sx={{ fontSize: { xs: '1.6rem', sm: '2rem' } }}>
                {title}
            </Typography>
            {subtitle && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {subtitle}
                </Typography>
            )}
        </Box>
        {action}
    </Box>
);

export default PageHeader;
