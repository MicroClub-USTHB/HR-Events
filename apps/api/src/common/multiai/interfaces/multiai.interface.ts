export interface IMultiaiEventPayload {
    external_id: string;
    name: string;
    starts_at: string;
    ends_at: string;
}

export interface IMultiaiPushResult {
    ok: boolean;
    error?: string;
}
