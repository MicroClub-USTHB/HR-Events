/** Selector of the row control that opened the drawer, so focus goes back to it on close. */
export const submissionLinkSelector = (submissionId: string) =>
  `[data-submission-link="${submissionId}"]`
