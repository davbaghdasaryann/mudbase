import { Collection, ObjectId } from 'mongodb';

export interface EntityKutakayin {
    _id?: ObjectId;
    accountId?: ObjectId;
    name: string;
    estimateId?: ObjectId;
    estimateName?: string;
    deleted?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export function getKutakayinsCollection(): Collection<EntityKutakayin> {
    return mongoDb_.collection('kutakayins');
}
