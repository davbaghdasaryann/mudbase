'use client';

import { useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import StackedLineChartIcon from '@mui/icons-material/StackedLineChart';
import { useTranslation } from 'react-i18next';
import ImgElement from '@/tsui/DomElements/ImgElement';
import * as Api from '@/api';
import { mainPrimaryColor } from '@/theme';

interface Props {
    open: boolean;
    onClose: () => void;
    onCreate: (record: { _id: string; name: string }) => void;
}

export default function KutakayinCreateDialog({ open, onClose, onCreate }: Props) {
    const { t } = useTranslation();
    const [name, setName] = useState('');
    const [saving, setSaving] = useState(false);

    const handleClose = () => { setName(''); onClose(); };

    const handleCreate = async () => {
        if (!name.trim()) return;
        setSaving(true);
        try {
            const result = await Api.requestSession<{ _id: string; name: string }>({
                command: 'kutakayin/create',
                body: { name: name.trim() },
            });
            setName('');
            onCreate(result);
        } catch {}
        finally { setSaving(false); }
    };

    return (
        <Dialog open={open} onClose={handleClose} fullWidth maxWidth='sm' PaperProps={{ sx: { borderRadius: 2 } }}>
            <DialogTitle sx={{ pb: 1.5 }}>
                <Stack direction='row' alignItems='center' sx={{ position: 'relative' }}>
                    <ImgElement src='/images/mudbase_header_title.svg' sx={{ height: 28 }} />
                    <Typography variant='h6' sx={{ fontWeight: 600, position: 'absolute', left: '50%', transform: 'translateX(-50%)', whiteSpace: 'nowrap' }}>
                        Ստեղծել վերլուծություն
                    </Typography>
                </Stack>
            </DialogTitle>
            <DialogContent dividers sx={{ px: 3, py: 3 }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                    <StackedLineChartIcon sx={{ fontSize: 56, color: mainPrimaryColor, opacity: 0.35 }} />
                    <TextField
                        autoFocus
                        fullWidth
                        label={t('Name')}
                        value={name}
                        onChange={e => setName(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter' && name.trim()) handleCreate(); }}
                        sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                    />
                </Box>
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
                <Button onClick={handleClose} sx={{ color: 'text.secondary', textTransform: 'none', borderRadius: 2 }}>
                    {t('Cancel')}
                </Button>
                <Button
                    variant='contained'
                    disabled={!name.trim() || saving}
                    onClick={handleCreate}
                    sx={{ bgcolor: mainPrimaryColor, borderRadius: '25px', textTransform: 'none', fontWeight: 600, px: 3, '&:hover': { bgcolor: '#009aab' }, '&.Mui-disabled': { bgcolor: mainPrimaryColor, opacity: 0.45, color: '#fff' } }}
                >
                    {saving ? t('Creating...') : t('Create')}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
