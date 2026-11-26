/**
 * Stage kinds of a workflow (spec S11, Data model).
 * @public
 */
export enum EnumWorkflowStageKind {
    intake = 'intake',
    review = 'review',
    accepted = 'accepted',
    waitlisted = 'waitlisted',
    rejected = 'rejected',
    checkpoint = 'checkpoint',
    attended = 'attended',
}
