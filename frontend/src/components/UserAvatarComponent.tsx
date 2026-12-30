'use client';

import React from 'react';
import { Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Slider } from '@mui/material';
import CameraAltOutlinedIcon from '@mui/icons-material/CameraAltOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import Cropper from 'react-easy-crop';
import { useTranslation } from 'react-i18next';
import * as Api from '@/api';

const BRAND = '#00abbe';

async function getCroppedImg(src: string, pixels: { x: number; y: number; width: number; height: number }): Promise<Blob> {
    const image = new Image();
    image.src = src;
    await new Promise(r => { image.onload = r; });
    const canvas = document.createElement('canvas');
    canvas.width = pixels.width;
    canvas.height = pixels.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(image, pixels.x, pixels.y, pixels.width, pixels.height, 0, 0, pixels.width, pixels.height);
    return new Promise((resolve, reject) => {
        canvas.toBlob(b => b ? resolve(b) : reject(new Error('Canvas empty')), 'image/jpeg');
    });
}

interface UserAvatarComponentProps {
    user: Api.ApiUser | undefined;
    size?: number;
    onUploaded?: (filename: string) => void;
}

export default function UserAvatarComponent({ user, size = 112, onUploaded }: UserAvatarComponentProps) {
    const { t } = useTranslation();
    const fileInputRef = React.useRef<HTMLInputElement | null>(null);
    const [imageSrc, setImageSrc] = React.useState<string | undefined>(Api.makeUserAvatarUrl(user));
    const [cropSrc, setCropSrc] = React.useState<string | undefined>();
    const [crop, setCrop] = React.useState({ x: 0, y: 0 });
    const [zoom, setZoom] = React.useState(1);
    const [croppedPixels, setCroppedPixels] = React.useState<{ x: number; y: number; width: number; height: number } | null>(null);
    const [uploading, setUploading] = React.useState(false);

    React.useEffect(() => { setImageSrc(Api.makeUserAvatarUrl(user)); }, [user?.profileAvatar]);

    const initials = user ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() : '';

    const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files?.length) return;
        const reader = new FileReader();
        reader.onload = () => { setCropSrc(reader.result as string); setCrop({ x: 0, y: 0 }); setZoom(1); };
        reader.readAsDataURL(e.target.files[0]);
        e.target.value = '';
    };

    const handleUpload = async () => {
        if (!cropSrc || !croppedPixels) return;
        setUploading(true);
        try {
            const blob = await getCroppedImg(cropSrc, croppedPixels);
            const fd = new FormData();
            fd.append('file', new File([blob], 'avatar.jpeg', { type: 'image/jpeg' }));
            const res = await Api.requestSession<{ profileAvatar: string }>({ command: 'profile/upload_avatar', body: fd });
            setImageSrc(URL.createObjectURL(blob));
            onUploaded?.(res.profileAvatar);
            setCropSrc(undefined);
        } finally { setUploading(false); }
    };

    return (
        <>
            <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
                <Box onClick={() => fileInputRef.current?.click()} sx={{
                    width: size, height: size, borderRadius: '50%',
                    bgcolor: imageSrc ? 'transparent' : BRAND,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    overflow: 'hidden', cursor: 'pointer',
                    boxShadow: '0 4px 20px rgba(0,171,190,0.25)',
                    fontSize: Math.round(size * 0.32), fontWeight: 700, color: '#fff',
                }}>
                    {imageSrc
                        ? <img src={imageSrc} alt='avatar' onError={() => setImageSrc(undefined)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : (initials || <PersonOutlineIcon sx={{ fontSize: Math.round(size * 0.45) }} />)
                    }
                </Box>
                <Box onClick={() => fileInputRef.current?.click()} sx={{
                    position: 'absolute', inset: 0, borderRadius: '50%',
                    bgcolor: 'rgba(0,0,0,0.38)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    opacity: 0, transition: 'opacity 0.2s', cursor: 'pointer',
                    '&:hover': { opacity: 1 },
                }}>
                    <CameraAltOutlinedIcon sx={{ color: '#fff', fontSize: Math.round(size * 0.25) }} />
                </Box>
                <input ref={fileInputRef} type='file' accept='image/*' style={{ display: 'none' }} onChange={handleFile} />
            </Box>

            <Dialog open={!!cropSrc} onClose={() => setCropSrc(undefined)} maxWidth='sm' fullWidth PaperProps={{ sx: { borderRadius: '12px' } }}>
                <DialogTitle sx={{ fontWeight: 600 }}>{t('Crop Photo')}</DialogTitle>
                <DialogContent>
                    <Box sx={{ position: 'relative', width: '100%', height: 300, bgcolor: '#1a1a1a', borderRadius: 2, overflow: 'hidden' }}>
                        {cropSrc && <Cropper image={cropSrc} crop={crop} zoom={zoom} cropShape='round' showGrid={false} aspect={1} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, px) => setCroppedPixels(px)} />}
                    </Box>
                    <Slider value={zoom} min={1} max={3} step={0.05} onChange={(_, v) => setZoom(v as number)} sx={{ mt: 2, color: BRAND }} />
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setCropSrc(undefined)} sx={{ color: 'text.secondary' }}>{t('Cancel')}</Button>
                    <Button onClick={handleUpload} disabled={uploading} variant='contained' sx={{ borderRadius: '8px', bgcolor: BRAND, '&:hover': { bgcolor: '#009aaa' } }}>
                        {uploading ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : t('Save')}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
