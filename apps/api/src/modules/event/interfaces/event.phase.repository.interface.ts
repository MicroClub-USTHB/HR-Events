import type {
    IEventPhase,
    IEventPhaseReorderItem,
} from '@modules/event/interfaces/event.phase.interface';

export interface IEventPhaseRepository {
    findOrderedByStaff(): Promise<IEventPhase[]>;
    findOneById(id: string): Promise<IEventPhase | null>;
    create(name: string, maxCount: number): Promise<IEventPhase | null>;
    updateNameById(id: string, name: string): Promise<IEventPhase | null>;
    reorder(items: IEventPhaseReorderItem[]): Promise<void>;
    deleteOneById(id: string): Promise<IEventPhase | null>;
}
