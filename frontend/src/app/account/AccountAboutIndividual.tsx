'use client';

import React from 'react';
import {
    Box, Chip, CircularProgress, Grid, IconButton, MenuItem,
    Select, TextField, Typography,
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

// ── Address tile (region + city grouped) ────────────────────────────────────
function AddressTile({ region, city, onSave }: { region: string; city: string; onSave: (region: string, city: string) => Promise<void> }) {
    const { t } = useTranslation();
    const [editing, setEditing] = React.useState(false);
    const [editRegion, setEditRegion] = React.useState(region);
    const [editCity, setEditCity] = React.useState(city);
    const [hovered, setHovered] = React.useState(false);
    const [saving, setSaving] = React.useState(false);

    React.useEffect(() => { setEditRegion(region); setEditCity(city); }, [region, city]);

    const startEdit = () => { setEditing(true); };
    const cancel = () => { setEditRegion(region); setEditCity(city); setEditing(false); };
    const save = async () => {
        if (editRegion === region && editCity === city) { setEditing(false); return; }
        setSaving(true);
        try { await onSave(editRegion, editCity); } finally { setSaving(false); setEditing(false); }
    };
    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') { e.preventDefault(); save(); }
        if (e.key === 'Escape') cancel();
    };

    const displayValue = [region, city].filter(Boolean).join(', ');
    const borderColor = editing ? BORDER_ACTIVE : hovered && !editing ? BORDER_HOVER : BORDER_DEFAULT;

    return (
        <Grid size={{ xs: 12, sm: 6 }}>
            <Box
                onMouseEnter={() => !editing && setHovered(true)}
                onMouseLeave={() => setHovered(false)}
                onClick={!editing ? startEdit : undefined}
                sx={{
                    display: 'flex', alignItems: 'flex-start', gap: 1.5, p: 1.5,
                    border: `1px solid ${borderColor}`, borderRadius: '10px',
                    backgroundColor: editing ? 'rgba(0,171,190,0.015)' : hovered && !editing ? 'rgba(0,171,190,0.02)' : '#fff',
                    transition: 'border-color 0.18s ease, background-color 0.15s ease',
                    cursor: !editing ? 'pointer' : 'default',
                    minHeight: 68,
                }}
            >
                <Box sx={{ width: 38, height: 38, borderRadius: '8px', backgroundColor: editing ? 'rgba(0,171,190,0.18)' : ICON_BG, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, mt: 0.25 }}>
                    <LocationOnOutlinedIcon sx={{ fontSize: 18, color: BRAND }} />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant='caption' sx={{ display: 'block', color: editing ? BRAND : 'text.disabled', fontSize: '0.70rem', letterSpacing: '0.05em', mb: 0.4, transition: 'color 0.18s ease', userSelect: 'none' }}>
                        {t('Address')}
                    </Typography>
                    {editing ? (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                            <TextField value={editRegion} onChange={e => setEditRegion(e.target.value)} onKeyDown={onKeyDown}
                                placeholder={t('Region')} size='small' variant='outlined' fullWidth autoFocus
                                sx={{ '& .MuiInputBase-input': { fontSize: '0.85rem' }, '& .MuiOutlinedInput-root': { borderRadius: '8px' } }} />
                            <TextField value={editCity} onChange={e => setEditCity(e.target.value)} onKeyDown={onKeyDown}
                                placeholder={t('City')} size='small' variant='outlined' fullWidth
                                sx={{ '& .MuiInputBase-input': { fontSize: '0.85rem' }, '& .MuiOutlinedInput-root': { borderRadius: '8px' } }} />
                            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                                {saving ? <CircularProgress size={18} sx={{ color: BRAND }} /> : (
                                    <>
                                        <IconButton size='small' onClick={save} sx={{ color: BRAND }}><CheckIcon sx={{ fontSize: 17 }} /></IconButton>
                                        <IconButton size='small' onClick={cancel} sx={{ color: 'text.disabled' }}><CloseIcon sx={{ fontSize: 17 }} /></IconButton>
                                    </>
                                )}
                            </Box>
                        </Box>
                    ) : (
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: '28px' }}>
                            <Typography sx={{ fontSize: '0.95rem', fontWeight: 500, color: displayValue ? 'text.secondary' : 'text.disabled' }}>
                                {displayValue || '—'}
                            </Typography>
                            {hovered && (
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
                        region={values.region ?? ''}
                        city={values.city ?? ''}
                        onSave={async (r, c) => {
                            await Api.requestSession<any>({ command: 'profile/update', values: { region: r, city: c } });
                            setValues(prev => ({ ...prev, region: r, city: c }));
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
