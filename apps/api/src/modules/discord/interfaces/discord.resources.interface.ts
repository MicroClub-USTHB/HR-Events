export interface IDiscordResource {
    name: string;
    id: string;
}

export interface IDiscordChannelResource extends IDiscordResource {
    type: 'text' | 'voice';
}

export interface IDiscordCategoryResource extends IDiscordResource {
    channels: IDiscordChannelResource[];
}

export interface IDiscordResources {
    categories: IDiscordCategoryResource[];
    roles: IDiscordResource[];
}
