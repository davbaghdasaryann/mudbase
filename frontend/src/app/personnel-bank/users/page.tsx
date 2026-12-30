'use client';

import React from 'react';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import PageContents from '@/components/PageContents';
import * as Api from 'api';

interface IndividualUser {
    _id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    createdAt?: string;
}

export default function PersonnelBankUsersPage() {
    const { t } = useTranslation();
    const [rows, setRows] = React.useState<IndividualUser[]>([]);
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        Api.requestSession<IndividualUser[]>({ command: 'personnel-bank/fetch_individuals' })
            .then(data => { setRows(data ?? []); })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, []);

    const columns: GridColDef[] = [
        {
            field: 'firstName',
            headerName: t('First Name'),
            flex: 1,
            minWidth: 130,
            valueGetter: (_, row) => [row.firstName, row.lastName].filter(Boolean).join(' ') || '—',
        },
        { field: 'email', headerName: t('Email'), flex: 1, minWidth: 200 },
        { field: 'phoneNumber', headerName: t('Phone'), flex: 1, minWidth: 140, valueGetter: (v: any) => v || '—' },
        {
            field: 'createdAt',
            headerName: t('Registered'),
            flex: 1,
            minWidth: 130,
            valueGetter: (v: any) => v ? new Date(v).toLocaleDateString() : '—',
        },
    ];

    return (
        <PageContents title={t('Individual Users')}>
            <Box sx={{ height: 600, width: '100%' }}>
                <DataGrid
                    rows={rows}
                    columns={columns}
                    getRowId={(row) => row._id}
                    loading={loading}
                    pageSizeOptions={[25, 50, 100]}
                    initialState={{ pagination: { paginationModel: { pageSize: 25 } } }}
                    disableRowSelectionOnClick
                />
            </Box>
        </PageContents>
    );
}
