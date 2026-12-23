import { Collection, ObjectId } from 'mongodb';
import { RentayinRow } from './entity_rentayin';

export interface EntityKutakayin {
    _id?: ObjectId;
    accountId?: ObjectId;
    name: string;
    estimateId?: ObjectId;
    estimateName?: string;
    rows?: RentayinRow[];
    deleted?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export function getKutakayinsCollection(): Collection<EntityKutakayin> {
    return mongoDb_.collection('kutakayins');
}
