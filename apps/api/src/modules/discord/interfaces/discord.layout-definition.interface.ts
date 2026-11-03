export interface IDiscordLayoutChannel {
    name: string;
    type: 'text' | 'voice';
}

export interface IDiscordLayoutCategory {
    name: string;
    channels: IDiscordLayoutChannel[];
}

export interface IDiscordLayoutRole {
    name: string;
    color?: number;
}

export interface IDiscordLayoutDefinition {
    categories: IDiscordLayoutCategory[];
    roles: IDiscordLayoutRole[];
}
