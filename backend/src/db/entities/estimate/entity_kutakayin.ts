import { Collection, ObjectId } from 'mongodb';
import { RentayinRow } from './entity_rentayin';

export interface KutakayinSubcontract {
    rowKey: string;
    rowName: string;
    volume?: number;
    companyId?: string;
    companyName?: string;
    unitPrice?: number;
}

export interface EntityKutakayin {
    _id?: ObjectId;
    accountId?: ObjectId;
    name: string;
    estimateId?: ObjectId;
    estimateName?: string;
    rows?: RentayinRow[];
    subcontracts?: KutakayinSubcontract[];
    deleted?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export function getKutakayinsCollection(): Collection<EntityKutakayin> {
    return mongoDb_.collection('kutakayins');
}
