export interface IDiscordResource {
    name: string;
    id: string;
}

export interface IDiscordResources {
    channels: IDiscordResource[];
    roles: IDiscordResource[];
}
