import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { FormDetailDto, FormDto, FormFieldDto } from '@hr-event/contracts'
import type {
  EventForm,
  FormField,
  FormFieldInput,
  FormFieldUpdateInput,
  FormInput,
  FormSettingsInput,
  LinkWebhookInput,
} from '../types'
import { formsKeys } from './keys'
import {
  toCreateFormDto,
  toCreateFormFieldDto,
  toEventForm,
  toEventFormDetail,
  toFormField,
  toLinkWebhookDto,
  toUpdateFormDto,
  toUpdateFormFieldDto,
} from './mappers'
import { formsService } from './service'

// The API answers with the form after a change. It goes straight into the detail cache (keeping the fields,
// which form answers do not carry), so the builder is already right when the caller shows its toast.
// The event's list is read again in the background.
function storeForm(queryClient: QueryClient, dto: FormDto) {
  queryClient.setQueryData<FormDetailDto>(
    formsKeys.detail(dto.id),
    (detail) => detail && { ...detail, ...dto, fields: detail.fields },
  )
  void queryClient.invalidateQueries({ queryKey: formsKeys.list(dto.eventId) })
  return toEventForm(dto)
}

function storeFields(
  queryClient: QueryClient,
  formId: string,
  update: (fields: FormFieldDto[]) => FormFieldDto[],
) {
  queryClient.setQueryData<FormDetailDto>(
    formsKeys.detail(formId),
    (detail) => detail && { ...detail, fields: update(detail.fields) },
  )
}

// A refused field change may mean the form moved on meanwhile (opened, field deleted): read it again.
const refetchForm = (queryClient: QueryClient, formId: string) =>
  queryClient.invalidateQueries({ queryKey: formsKeys.detail(formId) })

export function useCreateForm(eventId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: FormInput) => {
      const dto = await formsService.create(toCreateFormDto(eventId, input))
      queryClient.setQueryData(formsKeys.detail(dto.id), dto)
      void queryClient.invalidateQueries({ queryKey: formsKeys.list(eventId) })
      return toEventFormDetail(dto)
    },
  })
}

// The form travels with each call: the dialog that edits it is also the one that creates forms.
export function useUpdateForm() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      form,
      input,
    }: {
      form: EventForm
      input: FormSettingsInput
    }) =>
      storeForm(
        queryClient,
        await formsService.update(form.id, toUpdateFormDto(form, input)),
      ),
  })
}

// One hook per form action, so each button shows its own pending state.
function useFormAction(formId: string, call: (id: string) => Promise<FormDto>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => storeForm(queryClient, await call(formId)),
    onError: () => refetchForm(queryClient, formId),
  })
}

export const useOpenForm = (formId: string) =>
  useFormAction(formId, formsService.open)
export const useCloseForm = (formId: string) =>
  useFormAction(formId, formsService.close)
export const useArchiveForm = (formId: string) =>
  useFormAction(formId, formsService.archive)
export const useSyncWebhook = (formId: string) =>
  useFormAction(formId, formsService.syncWebhook)

export function useLinkWebhook(formId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: LinkWebhookInput) =>
      storeForm(
        queryClient,
        await formsService.linkWebhook(formId, toLinkWebhookDto(input)),
      ),
  })
}

export function useCreateFormField(formId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: FormFieldInput) => {
      const dto = await formsService.createField(
        toCreateFormFieldDto(formId, input),
      )
      storeFields(queryClient, formId, (fields) => [...fields, dto])
      return toFormField(dto)
    },
    onError: () => refetchForm(queryClient, formId),
  })
}

export function useUpdateFormField(formId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      field,
      input,
    }: {
      field: FormField
      input: FormFieldUpdateInput
    }) => {
      const dto = await formsService.updateField(
        field.id,
        toUpdateFormFieldDto(field, input),
      )
      storeFields(queryClient, formId, (fields) =>
        fields.map((current) => (current.id === dto.id ? dto : current)),
      )
      return toFormField(dto)
    },
    onError: () => refetchForm(queryClient, formId),
  })
}

// A dragged field lands at once (optimistic): the cache takes the new order before the request, and the
// API's answer (every field in its new order) replaces it. A refusal reads the form again, which rolls it back.
export function useReorderFormFields(formId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (fieldIds: string[]) => {
      const dtos = await formsService.reorderFields(formId, fieldIds)
      storeFields(queryClient, formId, () => dtos)
      return dtos.map(toFormField)
    },
    onMutate: async (fieldIds: string[]) => {
      await queryClient.cancelQueries({ queryKey: formsKeys.detail(formId) })
      storeFields(queryClient, formId, (fields) =>
        fieldIds.flatMap((id, index) => {
          const field = fields.find((current) => current.id === id)
          return field ? [{ ...field, position: index + 1 }] : []
        }),
      )
    },
    onError: () => refetchForm(queryClient, formId),
  })
}

// The positions of the fields after it shift, so the form is read again after a delete.
export function useDeleteFormField(formId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (fieldId: string) => {
      await formsService.deleteField(fieldId)
      storeFields(queryClient, formId, (fields) =>
        fields.filter((field) => field.id !== fieldId),
      )
    },
    onSettled: () => refetchForm(queryClient, formId),
  })
}
