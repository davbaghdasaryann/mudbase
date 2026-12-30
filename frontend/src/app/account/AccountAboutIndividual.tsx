'use client';

import React from 'react';
import {
    Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
    DialogTitle, Grid, IconButton, MenuItem, Select, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import PersonIcon from '@mui/icons-material/Person';
import BadgeIcon from '@mui/icons-material/Badge';
import RecentActorsOutlinedIcon from '@mui/icons-material/RecentActorsOutlined';
import CakeOutlinedIcon from '@mui/icons-material/CakeOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import LinkIcon from '@mui/icons-material/Link';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import { useTranslation } from 'react-i18next';
import * as Api from 'api';

const BRAND = '#00abbe';
const BORDER_DEFAULT = '#e5e7eb';
const BORDER_HOVER = 'rgba(0,171,190,0.35)';
const BORDER_ACTIVE = BRAND;
const ICON_BG = 'rgba(0,171,190,0.10)';

const SOCIAL_PLATFORMS = ['Instagram', 'LinkedIn', 'Facebook', 'Telegram', 'YouTube', 'TikTok', 'Twitter/X', 'Other'];

// ── Inline editable text tile ────────────────────────────────────────────────
interface InlineFieldProps {
    label: string;
    fieldId: string;
    value: string;
    icon: React.ReactElement;
    displayonly?: boolean;
    gridSize?: number | Record<string, number>;
    onSave: (fieldId: string, value: string) => Promise<void>;
    onActivate?: () => void;
    forceClose?: boolean;
    inputType?: string;
}

function InlineField({ label, fieldId, value, icon, displayonly, gridSize = { xs: 12, sm: 6 }, onSave, onActivate, forceClose, inputType }: InlineFieldProps) {
    const [editing, setEditing] = React.useState(false);
    const [editValue, setEditValue] = React.useState(value);
    const [hovered, setHovered] = React.useState(false);
    const [saving, setSaving] = React.useState(false);
    const inputRef = React.useRef<HTMLInputElement | null>(null);

    React.useEffect(() => { setEditValue(value); }, [value]);
    React.useEffect(() => { if (forceClose && editing) { setEditValue(value); setEditing(false); } }, [forceClose]);
    React.useEffect(() => { if (editing && inputRef.current) { inputRef.current.focus(); } }, [editing]);

    const startEdit = () => { if (!displayonly && !saving) { onActivate?.(); setEditing(true); } };
    const save = async () => {
        if (editValue === value) { setEditing(false); return; }
        setSaving(true);
        try { await onSave(fieldId, editValue); }
        finally { setSaving(false); setEditing(false); }
    };
    const cancel = () => { setEditValue(value); setEditing(false); };
    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') { e.preventDefault(); save(); }
        if (e.key === 'Escape') cancel();
    };

    const isClickable = !displayonly && !editing;
    const borderColor = editing ? BORDER_ACTIVE : hovered && isClickable ? BORDER_HOVER : BORDER_DEFAULT;

    return (
        <Grid size={gridSize}>
            <Box
                onMouseEnter={() => isClickable && setHovered(true)}
                onMouseLeave={() => setHovered(false)}
                onClick={isClickable ? startEdit : undefined}
                sx={{
                    display: 'flex', alignItems: 'flex-start', gap: 1.5, p: 1.5,
                    border: `1px solid ${borderColor}`, borderRadius: '10px',
                    backgroundColor: editing ? 'rgba(0,171,190,0.015)' : hovered && isClickable ? 'rgba(0,171,190,0.02)' : '#fff',
                    transition: 'border-color 0.18s ease, background-color 0.15s ease',
                    cursor: isClickable ? 'pointer' : 'default',
                    minHeight: 68,
                }}
            >
                <Box sx={{ width: 38, height: 38, borderRadius: '8px', backgroundColor: editing ? 'rgba(0,171,190,0.18)' : ICON_BG, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, mt: 0.25 }}>
                    {React.cloneElement(icon, { sx: { fontSize: 18, color: BRAND } } as any)}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant='caption' sx={{ display: 'block', color: editing ? BRAND : 'text.disabled', fontSize: '0.70rem', letterSpacing: '0.05em', mb: 0.4, transition: 'color 0.18s ease', userSelect: 'none' }}>
                        {label}
                    </Typography>
                    {editing ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <TextField
                                inputRef={inputRef} value={editValue} type={inputType}
                                onChange={e => setEditValue(e.target.value)} onKeyDown={onKeyDown}
                                variant='standard' fullWidth
                                sx={{ '& .MuiInput-root': { fontSize: '0.95rem', fontWeight: 500 }, '& .MuiInput-underline:before': { borderBottom: 'none' }, '& .MuiInput-underline:after': { borderBottom: 'none' }, '& .MuiInput-underline:hover:not(.Mui-disabled):before': { borderBottom: 'none' } }}
                            />
                            <Box sx={{ display: 'flex', flexShrink: 0 }}>
                                {saving ? <CircularProgress size={18} sx={{ color: BRAND, mx: 1 }} /> : (
                                    <>
                                        <IconButton size='small' onClick={save} sx={{ color: BRAND }}><CheckIcon sx={{ fontSize: 17 }} /></IconButton>
                                        <IconButton size='small' onClick={cancel} sx={{ color: 'text.disabled' }}><CloseIcon sx={{ fontSize: 17 }} /></IconButton>
                                    </>
                                )}
                            </Box>
                        </Box>
                    ) : (
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: '28px' }}>
                            <Typography sx={{ fontSize: '0.95rem', fontWeight: 500, color: value ? 'text.secondary' : 'text.disabled' }}>
                                {value || '—'}
                            </Typography>
                            {isClickable && hovered && (
                                <IconButton size='small' onClick={e => { e.stopPropagation(); startEdit(); }} sx={{ color: 'rgba(0,171,190,0.45)', flexShrink: 0, ml: 1, '&:hover': { color: BRAND } }}>
                                    <EditOutlinedIcon sx={{ fontSize: 15 }} />
                                </IconButton>
                            )}
                        </Box>
                    )}
                </Box>
            </Box>
        </Grid>
    );
}

// ── Address tile → opens modal ───────────────────────────────────────────────
interface AddressData { region: string; city: string; street: string; building: string; apartment: string; }
function AddressTile({ data, onSave }: { data: AddressData; onSave: (d: AddressData) => Promise<void> }) {
    const { t } = useTranslation();
    const [open, setOpen] = React.useState(false);
    const [draft, setDraft] = React.useState(data);
    const [hovered, setHovered] = React.useState(false);
    const [saving, setSaving] = React.useState(false);

    React.useEffect(() => { setDraft(data); }, [data]);

    const handleOpen = () => { setDraft(data); setOpen(true); };
    const handleClose = () => { setOpen(false); };
    const handleSave = async () => {
        setSaving(true);
        try { await onSave(draft); setOpen(false); } finally { setSaving(false); }
    };
    const set = (field: keyof AddressData) => (e: React.ChangeEvent<HTMLInputElement>) =>
        setDraft(prev => ({ ...prev, [field]: e.target.value }));

    const summary = [data.region, data.city, data.street, data.building, data.apartment].filter(Boolean).join(', ');
    const fieldSx = { '& .MuiInputBase-input': { fontSize: '0.9rem' }, '& .MuiOutlinedInput-root': { borderRadius: '8px' } };

    return (
        <>
            <Grid size={{ xs: 12, sm: 6 }}>
                <Box
                    onMouseEnter={() => setHovered(true)}
                    onMouseLeave={() => setHovered(false)}
                    onClick={handleOpen}
                    sx={{
                        display: 'flex', alignItems: 'flex-start', gap: 1.5, p: 1.5,
                        border: `1px solid ${hovered ? BORDER_HOVER : BORDER_DEFAULT}`, borderRadius: '10px',
                        backgroundColor: hovered ? 'rgba(0,171,190,0.02)' : '#fff',
                        transition: 'border-color 0.18s ease, background-color 0.15s ease',
                        cursor: 'pointer', minHeight: 68,
                    }}
                >
                    <Box sx={{ width: 38, height: 38, borderRadius: '8px', backgroundColor: ICON_BG, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, mt: 0.25 }}>
                        <LocationOnOutlinedIcon sx={{ fontSize: 18, color: BRAND }} />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant='caption' sx={{ display: 'block', color: 'text.disabled', fontSize: '0.70rem', letterSpacing: '0.05em', mb: 0.4, userSelect: 'none' }}>
                            {t('Address')}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: '28px' }}>
                            <Typography sx={{ fontSize: '0.95rem', fontWeight: 500, color: summary ? 'text.secondary' : 'text.disabled', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {summary || '—'}
                            </Typography>
                            {hovered && (
                                <IconButton size='small' sx={{ color: 'rgba(0,171,190,0.45)', flexShrink: 0, ml: 1, '&:hover': { color: BRAND } }}>
                                    <EditOutlinedIcon sx={{ fontSize: 15 }} />
                                </IconButton>
                            )}
                        </Box>
                    </Box>
                </Box>
            </Grid>

            <Dialog open={open} onClose={handleClose} maxWidth='xs' fullWidth
                PaperProps={{ sx: { borderRadius: '14px' } }}>
                <DialogTitle sx={{ pb: 1, fontWeight: 600, fontSize: '1rem' }}>{t('Address')}</DialogTitle>
                <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '12px !important' }}>
                    <TextField label={t('Region')} value={draft.region} onChange={set('region')} size='small' variant='outlined' fullWidth sx={fieldSx} />
                    <TextField label={t('City')} value={draft.city} onChange={set('city')} size='small' variant='outlined' fullWidth sx={fieldSx} />
                    <TextField label={t('Street')} value={draft.street} onChange={set('street')} size='small' variant='outlined' fullWidth sx={fieldSx} />
                    <Box sx={{ display: 'flex', gap: 1.5 }}>
                        <TextField label={t('Building')} value={draft.building} onChange={set('building')} size='small' variant='outlined' fullWidth sx={fieldSx} />
                        <TextField label={t('Apartment')} value={draft.apartment} onChange={set('apartment')} size='small' variant='outlined' fullWidth sx={fieldSx} />
                    </Box>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
                    <Button onClick={handleClose} variant='text' sx={{ color: 'text.secondary', borderRadius: '8px' }}>{t('Cancel')}</Button>
                    <Button onClick={handleSave} variant='contained' disabled={saving}
                        sx={{ bgcolor: BRAND, borderRadius: '8px', '&:hover': { bgcolor: '#009aaa' }, minWidth: 90 }}>
                        {saving ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : t('Save')}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}

// ── Social links tile ────────────────────────────────────────────────────────
function SocialLinksTile({ links, onSave }: { links: { platform: string; url: string }[]; onSave: (links: { platform: string; url: string }[]) => Promise<void> }) {
    const { t } = useTranslation();
    const [items, setItems] = React.useState(links);
    const [adding, setAdding] = React.useState(false);
    const [newPlatform, setNewPlatform] = React.useState(SOCIAL_PLATFORMS[0]);
    const [newUrl, setNewUrl] = React.useState('');
    const [saving, setSaving] = React.useState(false);

    React.useEffect(() => { setItems(links); }, [links]);

    const handleRemove = async (index: number) => {
        const next = items.filter((_, i) => i !== index);
        setSaving(true);
        try { await onSave(next); setItems(next); } finally { setSaving(false); }
    };

    const handleAdd = async () => {
        if (!newUrl.trim()) { setAdding(false); setNewUrl(''); return; }
        const next = [...items, { platform: newPlatform, url: newUrl.trim() }];
        setSaving(true);
        try { await onSave(next); setItems(next); setAdding(false); setNewUrl(''); setNewPlatform(SOCIAL_PLATFORMS[0]); }
        finally { setSaving(false); }
    };

    return (
        <Grid size={{ xs: 12, sm: 6 }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, p: 1.5, border: `1px solid ${BORDER_DEFAULT}`, borderRadius: '10px', backgroundColor: '#fff', minHeight: 68 }}>
                <Box sx={{ width: 38, height: 38, borderRadius: '8px', backgroundColor: ICON_BG, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, mt: 0.25 }}>
                    <LinkIcon sx={{ fontSize: 18, color: BRAND }} />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant='caption' sx={{ display: 'block', color: 'text.disabled', fontSize: '0.70rem', letterSpacing: '0.05em', mb: 0.6, userSelect: 'none' }}>
                        {t('Social Links')}
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: items.length ? 1 : 0 }}>
                        {items.map((item, i) => (
                            <Chip
                                key={i}
                                label={`${item.platform}: ${item.url}`}
                                size='small'
                                onDelete={() => handleRemove(i)}
                                sx={{ bgcolor: 'rgba(0,171,190,0.08)', color: 'text.secondary', fontSize: '0.78rem', '& .MuiChip-deleteIcon': { color: 'rgba(0,0,0,0.3)', '&:hover': { color: BRAND } } }}
                            />
                        ))}
                    </Box>
                    {adding ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5, flexWrap: 'wrap' }}>
                            <Select value={newPlatform} onChange={e => setNewPlatform(e.target.value)} size='small' variant='outlined'
                                sx={{ minWidth: 130, fontSize: '0.85rem', borderRadius: '8px', '& .MuiOutlinedInput-notchedOutline': { borderRadius: '8px' } }}>
                                {SOCIAL_PLATFORMS.map(p => <MenuItem key={p} value={p} sx={{ fontSize: '0.85rem' }}>{p}</MenuItem>)}
                            </Select>
                            <TextField
                                value={newUrl} onChange={e => setNewUrl(e.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') { setAdding(false); setNewUrl(''); } }}
                                placeholder='URL or username' size='small' variant='outlined' autoFocus
                                sx={{ flex: 1, minWidth: 140, '& .MuiInputBase-input': { fontSize: '0.85rem' }, '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                            />
                            {saving ? <CircularProgress size={18} sx={{ color: BRAND }} /> : (
                                <>
                                    <IconButton size='small' onClick={handleAdd} sx={{ color: BRAND }}><CheckIcon sx={{ fontSize: 17 }} /></IconButton>
                                    <IconButton size='small' onClick={() => { setAdding(false); setNewUrl(''); }} sx={{ color: 'text.disabled' }}><CloseIcon sx={{ fontSize: 17 }} /></IconButton>
                                </>
                            )}
                        </Box>
                    ) : (
                        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, cursor: 'pointer', color: BRAND, mt: items.length ? 0 : 0.25 }} onClick={() => setAdding(true)}>
                            <AddIcon sx={{ fontSize: 16 }} />
                            <Typography sx={{ fontSize: '0.82rem', fontWeight: 500 }}>{t('Add')}</Typography>
                        </Box>
                    )}
                </Box>
            </Box>
        </Grid>
    );
}

// ── Activity regions tile ────────────────────────────────────────────────────
function ActivityRegionsTile({ regions, onSave }: { regions: string[]; onSave: (regions: string[]) => Promise<void> }) {
    const { t } = useTranslation();
    const [items, setItems] = React.useState(regions);
    const [adding, setAdding] = React.useState(false);
    const [newRegion, setNewRegion] = React.useState('');
    const [saving, setSaving] = React.useState(false);

    React.useEffect(() => { setItems(regions); }, [regions]);

    const handleRemove = async (index: number) => {
        const next = items.filter((_, i) => i !== index);
        setSaving(true);
        try { await onSave(next); setItems(next); } finally { setSaving(false); }
    };

    const handleAdd = async () => {
        if (!newRegion.trim()) { setAdding(false); setNewRegion(''); return; }
        const next = [...items, newRegion.trim()];
        setSaving(true);
        try { await onSave(next); setItems(next); setAdding(false); setNewRegion(''); }
        finally { setSaving(false); }
    };

    return (
        <Grid size={{ xs: 12, sm: 6 }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, p: 1.5, border: `1px solid ${BORDER_DEFAULT}`, borderRadius: '10px', backgroundColor: '#fff', minHeight: 68 }}>
                <Box sx={{ width: 38, height: 38, borderRadius: '8px', backgroundColor: ICON_BG, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, mt: 0.25 }}>
                    <MapOutlinedIcon sx={{ fontSize: 18, color: BRAND }} />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant='caption' sx={{ display: 'block', color: 'text.disabled', fontSize: '0.70rem', letterSpacing: '0.05em', mb: 0.6, userSelect: 'none' }}>
                        {t('Places of Activity')}
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: items.length ? 1 : 0 }}>
                        {items.map((region, i) => (
                            <Chip key={i} label={region} size='small' onDelete={() => handleRemove(i)}
                                sx={{ bgcolor: 'rgba(0,171,190,0.08)', color: 'text.secondary', fontSize: '0.78rem', '& .MuiChip-deleteIcon': { color: 'rgba(0,0,0,0.3)', '&:hover': { color: BRAND } } }} />
                        ))}
                    </Box>
                    {adding ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                            <TextField
                                value={newRegion} onChange={e => setNewRegion(e.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') { setAdding(false); setNewRegion(''); } }}
                                placeholder={t('Region or city')} size='small' variant='outlined' autoFocus
                                sx={{ flex: 1, '& .MuiInputBase-input': { fontSize: '0.85rem' }, '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                            />
                            {saving ? <CircularProgress size={18} sx={{ color: BRAND }} /> : (
                                <>
                                    <IconButton size='small' onClick={handleAdd} sx={{ color: BRAND }}><CheckIcon sx={{ fontSize: 17 }} /></IconButton>
                                    <IconButton size='small' onClick={() => { setAdding(false); setNewRegion(''); }} sx={{ color: 'text.disabled' }}><CloseIcon sx={{ fontSize: 17 }} /></IconButton>
                                </>
                            )}
                        </Box>
                    ) : (
                        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, cursor: 'pointer', color: BRAND, mt: items.length ? 0 : 0.25 }} onClick={() => setAdding(true)}>
                            <AddIcon sx={{ fontSize: 16 }} />
                            <Typography sx={{ fontSize: '0.82rem', fontWeight: 500 }}>{t('Add')}</Typography>
                        </Box>
                    )}
                </Box>
            </Box>
        </Grid>
    );
}

// ── Main component ───────────────────────────────────────────────────────────
interface AboutIndividualPageProps {
    onNameChanged?: (firstName: string, lastName: string) => void;
}

export default function AboutIndividualPage({ onNameChanged }: AboutIndividualPageProps) {
    const { t } = useTranslation();
    const [profile, setProfile] = React.useState<Api.ApiUser | null>(null);
    const [values, setValues] = React.useState<Record<string, string>>({});
    const [activeFieldId, setActiveFieldId] = React.useState<string | null>(null);

    React.useEffect(() => {
        Api.requestSession<Api.ApiUser>({ command: 'profile/get' }).then(data => {
            if (!data) return;
            setProfile(data);
            setValues({
                firstName:   data.firstName   ?? '',
                middleName:  data.middleName  ?? '',
                lastName:    data.lastName    ?? '',
                phoneNumber: data.phoneNumber ?? '',
                birthday:    data.birthday    ?? '',
                region:      data.region      ?? '',
                city:        data.city        ?? '',
                street:      data.street      ?? '',
                building:    data.building    ?? '',
                apartment:   data.apartment   ?? '',
            });
            onNameChanged?.(data.firstName ?? '', data.lastName ?? '');
        });
    }, []);

    const handleSave = React.useCallback(async (fieldId: string, value: string) => {
        await Api.requestSession<any>({ command: 'profile/update', values: { [fieldId]: value } });
        setValues(prev => {
            const next = { ...prev, [fieldId]: value };
            if (fieldId === 'firstName' || fieldId === 'lastName') {
                onNameChanged?.(fieldId === 'firstName' ? value : prev.firstName, fieldId === 'lastName' ? value : prev.lastName);
            }
            return next;
        });
    }, [onNameChanged]);

    const handleSaveArray = React.useCallback(async (fieldId: string, value: any) => {
        await Api.requestSession<any>({ command: 'profile/update', values: { [fieldId]: value } });
        setProfile(prev => prev ? { ...prev, [fieldId]: value } : prev);
    }, []);

    if (!profile) {
        return <Box sx={{ p: 2 }}><Typography color='text.disabled'>{t('Loading...')}</Typography></Box>;
    }

    const field = (id: string, label: string, icon: React.ReactElement, opts?: Partial<InlineFieldProps>) => (
        <InlineField key={id} label={label} fieldId={id} value={values[id] ?? ''} icon={icon}
            onSave={handleSave} onActivate={() => setActiveFieldId(id)}
            forceClose={activeFieldId !== null && activeFieldId !== id} {...opts} />
    );

    return (
        <Box sx={{ width: '100%', overflowY: 'auto', pb: 3 }}>
            <Box sx={{ backgroundColor: '#fff', borderRadius: '14px', boxShadow: '0 2px 12px rgba(0,0,0,0.07)', p: { xs: 1.5, sm: 2.5 } }}>
                <Grid container spacing={1.5}>
                    {field('firstName',   t('First Name'),   <PersonIcon />)}
                    {field('lastName',    t('Last Name'),    <BadgeIcon />)}
                    {field('middleName',  t('Middle Name'),  <RecentActorsOutlinedIcon />)}
                    {field('birthday',    t('Birthday'),     <CakeOutlinedIcon />, { inputType: 'date' })}
                    <InlineField label={t('Email')} fieldId='email' value={profile.email ?? ''} icon={<EmailIcon />} displayonly onSave={handleSave} />
                    {field('phoneNumber', t('Phone Number'), <PhoneIcon />)}
                    <AddressTile
                        data={{
                            region:    values.region    ?? '',
                            city:      values.city      ?? '',
                            street:    values.street    ?? '',
                            building:  values.building  ?? '',
                            apartment: values.apartment ?? '',
                        }}
                        onSave={async (d) => {
                            await Api.requestSession<any>({ command: 'profile/update', values: d });
                            setValues(prev => ({ ...prev, ...d }));
                        }}
                    />
                    <SocialLinksTile
                        links={profile.socialLinks ?? []}
                        onSave={links => handleSaveArray('socialLinks', links)}
                    />
                    <ActivityRegionsTile
                        regions={profile.activityRegions ?? []}
                        onSave={regions => handleSaveArray('activityRegions', regions)}
                    />
                </Grid>
            </Box>
        </Box>
    );
}
