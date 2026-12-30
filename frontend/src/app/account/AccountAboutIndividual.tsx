'use client';

import React from 'react';
import {
    Box,
    CircularProgress,
    Grid,
    IconButton,
    Link,
    TextField,
    Typography,
} from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import PersonIcon from '@mui/icons-material/Person';
import BadgeIcon from '@mui/icons-material/Badge';
import { useTranslation } from 'react-i18next';
import * as Api from 'api';

const BRAND = '#00abbe';
const BORDER_DEFAULT = '#e5e7eb';
const BORDER_HOVER = 'rgba(0,171,190,0.35)';
const BORDER_ACTIVE = BRAND;
const ICON_BG = 'rgba(0,171,190,0.10)';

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
}

function InlineField({ label, fieldId, value, icon, displayonly, gridSize = { xs: 12, sm: 6 }, onSave, onActivate, forceClose }: InlineFieldProps) {
    const [editing, setEditing] = React.useState(false);
    const [editValue, setEditValue] = React.useState(value);
    const [hovered, setHovered] = React.useState(false);
    const [saving, setSaving] = React.useState(false);
    const inputRef = React.useRef<HTMLInputElement | null>(null);

    React.useEffect(() => { setEditValue(value); }, [value]);
    React.useEffect(() => { if (forceClose && editing) { setEditValue(value); setEditing(false); } }, [forceClose]);
    React.useEffect(() => {
        if (editing && inputRef.current) {
            inputRef.current.focus();
            const len = inputRef.current.value.length;
            inputRef.current.setSelectionRange(len, len);
        }
    }, [editing]);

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
                <Box sx={{
                    width: 38, height: 38, borderRadius: '8px',
                    backgroundColor: editing ? 'rgba(0,171,190,0.18)' : ICON_BG,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, mt: 0.25,
                    transition: 'background-color 0.18s ease',
                }}>
                    {React.cloneElement(icon, { sx: { fontSize: 18, color: BRAND } } as any)}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant='caption' sx={{
                        display: 'block', color: editing ? BRAND : 'text.disabled',
                        fontSize: '0.70rem', letterSpacing: '0.05em', mb: 0.4,
                        transition: 'color 0.18s ease', userSelect: 'none',
                    }}>
                        {label}
                    </Typography>
                    {editing ? (
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5 }}>
                            <TextField
                                inputRef={inputRef} value={editValue}
                                onChange={e => setEditValue(e.target.value)}
                                onKeyDown={onKeyDown} variant='standard' fullWidth
                                sx={{
                                    '& .MuiInput-root': { fontSize: '0.95rem', fontWeight: 500, color: 'text.primary' },
                                    '& .MuiInput-underline:before': { borderBottom: 'none' },
                                    '& .MuiInput-underline:after': { borderBottom: 'none' },
                                    '& .MuiInput-underline:hover:not(.Mui-disabled):before': { borderBottom: 'none' },
                                }}
                            />
                            <Box sx={{ display: 'flex', flexShrink: 0, alignItems: 'center' }}>
                                {saving ? (
                                    <CircularProgress size={18} sx={{ color: BRAND, mx: 1 }} />
                                ) : (
                                    <>
                                        <IconButton size='small' onClick={save} sx={{ color: BRAND, '&:hover': { backgroundColor: 'rgba(0,171,190,0.1)' } }}>
                                            <CheckIcon sx={{ fontSize: 17 }} />
                                        </IconButton>
                                        <IconButton size='small' onClick={cancel} sx={{ color: 'text.disabled', '&:hover': { backgroundColor: 'rgba(0,0,0,0.05)' } }}>
                                            <CloseIcon sx={{ fontSize: 17 }} />
                                        </IconButton>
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
                                <IconButton size='small' onClick={e => { e.stopPropagation(); startEdit(); }}
                                    sx={{ color: 'rgba(0,171,190,0.45)', flexShrink: 0, ml: 1, '&:hover': { color: BRAND, backgroundColor: 'rgba(0,171,190,0.08)' } }}>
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

interface UserProfile {
    firstName?: string;
    lastName?: string;
    email?: string;
    phoneNumber?: string;
}

interface AboutIndividualPageProps {
    onNameChanged?: (firstName: string, lastName: string) => void;
}

export default function AboutIndividualPage({ onNameChanged }: AboutIndividualPageProps) {
    const { t } = useTranslation();
    const [profile, setProfile] = React.useState<UserProfile | null>(null);
    const [values, setValues] = React.useState<Record<string, string>>({});
    const [activeFieldId, setActiveFieldId] = React.useState<string | null>(null);

    React.useEffect(() => {
        Api.requestSession<UserProfile>({ command: 'profile/get' }).then(data => {
            if (!data) return;
            setProfile(data);
            setValues({
                firstName:   data.firstName   ?? '',
                lastName:    data.lastName    ?? '',
                phoneNumber: data.phoneNumber ?? '',
            });
            onNameChanged?.(data.firstName ?? '', data.lastName ?? '');
        });
    }, []);

    const handleSave = React.useCallback(async (fieldId: string, value: string) => {
        await Api.requestSession<any>({ command: 'profile/update', values: { [fieldId]: value } });
        setValues(prev => {
            const next = { ...prev, [fieldId]: value };
            if (fieldId === 'firstName' || fieldId === 'lastName') {
                const fn = fieldId === 'firstName' ? value : prev.firstName;
                const ln = fieldId === 'lastName'  ? value : prev.lastName;
                onNameChanged?.(fn, ln);
            }
            return next;
        });
    }, [onNameChanged]);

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
                    <InlineField label={t('Email')} fieldId='email' value={profile.email ?? ''} icon={<EmailIcon />} displayonly onSave={handleSave} />
                    {field('phoneNumber', t('Phone Number'), <PhoneIcon />)}
                </Grid>
            </Box>
        </Box>
    );
}
