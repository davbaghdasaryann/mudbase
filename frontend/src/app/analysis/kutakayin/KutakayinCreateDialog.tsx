'use client';

import { useState } from 'react';
import { Box, Button, Dialog, DialogContent, DialogTitle, IconButton, TextField } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useTranslation } from 'react-i18next';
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
        <Dialog open={open} onClose={onClose} fullWidth maxWidth='xs'>
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
                {t('Create')} {t('Kutakayin')}
                <IconButton size='small' onClick={onClose}><CloseIcon fontSize='small' /></IconButton>
            </DialogTitle>
            <DialogContent>
                <TextField
                    autoFocus
                    fullWidth
                    label={t('Name')}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') handleCreate(); }}
                    sx={{ mt: 1 }}
                />
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                    <Button
                        variant='contained'
                        disabled={!name.trim() || saving}
                        onClick={handleCreate}
                        sx={{ bgcolor: mainPrimaryColor, borderRadius: '25px', textTransform: 'none', fontWeight: 600, '&:hover': { bgcolor: '#009aab' } }}
                    >
                        {saving ? t('Creating...') : t('Create')}
                    </Button>
                </Box>
            </DialogContent>
        </Dialog>
    );
}
