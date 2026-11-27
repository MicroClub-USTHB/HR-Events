import { useMutation } from '@tanstack/react-query'
import type { PublicFormSubmitAnswers } from '../types'
import { toSubmitAnswersDto } from './mappers'
import { publicFormsService } from './service'

// The API answers 202 once the outbox row is stored; there is nothing to invalidate on this page.
export function useSubmitAnswers(slug: string) {
  return useMutation({
    mutationFn: (answers: PublicFormSubmitAnswers) =>
      publicFormsService.submit(slug, toSubmitAnswersDto(answers)),
  })
}
