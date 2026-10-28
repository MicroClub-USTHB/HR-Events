export interface IDiscordLayoutChannel {
    name: string;
    type: 'text' | 'voice';
}

export interface IDiscordLayoutRole {
    name: string;
    color?: number;
}

export interface IDiscordLayoutDefinition {
    categoryName: string;
    channels: IDiscordLayoutChannel[];
    roles: IDiscordLayoutRole[];
}
