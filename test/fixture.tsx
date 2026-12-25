import { MantineSchemaForm } from '@cerebruminc/mantine-schema-form';
import { Button, MantineProvider, Modal, Stack } from '@mantine/core';
import type Form from '@rjsf/core';
import type { FormProps } from '@rjsf/core';
import { customizeValidator } from '@rjsf/validator-ajv8';
import ajvErrors from 'ajv-errors';
import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const validator = customizeValidator();
ajvErrors(validator.ajv);
const recipients = {
  type: 'array' as const,
  title: 'Recipients',
  description: 'Press Enter to add an email',
  items: { type: 'string' as const, format: 'email' },
};
const tags = { 'ui:widget': 'TagsInputWidget', 'ui:options': { clearable: true } };
const email = 'first@example.test';

type Example = Pick<FormProps, 'schema' | 'initialFormData' | 'uiSchema' | 'widgets' | 'customValidate'>;
const examples: Record<string, Example> = {
  email: {
    schema: { type: 'object', properties: { recipients } },
    uiSchema: { recipients: tags },
    initialFormData: { recipients: [email] },
  },
  nested: {
    schema: {
      type: 'array',
      items: { type: 'object', properties: { contacts: recipients, rows: recipients } },
    },
    uiSchema: { items: { contacts: tags } },
    initialFormData: [
      { contacts: [email], rows: [email] },
      { contacts: [email, 'broken'], rows: [email, 'broken'] },
    ],
    customValidate: (_data, errors) => {
      const contacts = errors[1]?.contacts;
      contacts?.addError('Check the list');
      contacts?.[1]?.addError('Use a work address');
      return errors;
    },
  },
  dialog: {
    schema: {
      type: 'object',
      properties: {
        tier: {
          title: 'Tier',
          type: ['string', 'number'],
          oneOf: [
            { const: '', title: '' },
            { const: 0, title: 'Zero' },
            { const: 1, title: 'One' },
          ],
        },
        enabled: { type: 'boolean', title: 'Enabled', enum: [true, false] },
        items: {
          type: 'array',
          title: 'Numbers',
          uniqueItems: true,
          items: { type: 'integer', enum: [0, 2, 4] },
        },
        code: { type: 'string', title: 'Code', description: 'Use four digits', pattern: '^\\d{2}-\\d{2}$' },
        note: { type: 'string', title: 'Note' },
      },
      required: ['code'],
    },
    uiSchema: {
      tier: { 'ui:options': { clearable: true, emptyValue: '' } },
      enabled: { 'ui:widget': 'select' },
      items: { 'ui:options': { clearable: true } },
      code: { 'ui:widget': 'MaskedInputWidget', 'ui:options': { mask: '00-00' } },
      note: { 'ui:widget': 'DebouncedTextWidget', 'ui:options': { debounce: 30000 } },
    },
    initialFormData: { tier: '', enabled: true, items: [2] },
  },
  overrides: {
    schema: {
      type: 'object',
      properties: {
        choice: {
          type: 'string',
          title: 'Choice',
          oneOf: [
            { const: '', title: 'No preference' },
            { const: 'y', title: 'Yes' },
          ],
        },
        range: { type: ['array', 'null'], title: 'Dates', items: { type: 'string' } },
        recipients,
      },
    },
    initialFormData: { choice: 'y', range: ['2026-05-05', '2026-05-12'], recipients: [email] },
    uiSchema: {
      recipients: tags,
      range: { 'ui:widget': 'DateRangePickerWidget', 'ui:options': { clearable: true } },
    },
    widgets: { TagsInputWidget: ({ value }) => <p>Custom list of {value.length}</p> },
  },
};

function ExampleForm({ example }: { example: Example }) {
  const ref = useRef<Form>(null);
  const [saved, setSaved] = useState<unknown[]>([]);
  const [paths, setPaths] = useState<(string | undefined)[]>([]);
  return (
    <Stack>
      <MantineSchemaForm
        {...example}
        ref={ref}
        validator={validator}
        showErrorList={false}
        noHtml5Validate
        onError={(errors) => setPaths(errors.map((error) => error.property))}
        onSubmit={({ formData }) => setSaved((prev) => [...prev, formData])}
      >
        <button hidden type="submit">
          Submit
        </button>
      </MantineSchemaForm>
      <Button onClick={() => ref.current?.submit()}>Save</Button>
      <div role="status">{saved.length > 0 && 'Saved'}</div>
      <pre hidden data-testid="saved">
        {JSON.stringify(saved)}
      </pre>
      <pre hidden data-testid="paths">
        {JSON.stringify(paths)}
      </pre>
    </Stack>
  );
}

const key = window.location.hash.slice(1);
const app = document.getElementById('app');
if (!app) throw new Error('Missing app element');
createRoot(app).render(
  <MantineProvider>
    {key === 'dialog' ? (
      <Modal opened onClose={() => {}} title="Edit">
        <ExampleForm example={examples.dialog} />
      </Modal>
    ) : (
      <>
        <ExampleForm example={examples[key] ?? examples.email} />
        {key === 'pair' && <ExampleForm example={examples.email} />}
      </>
    )}
  </MantineProvider>,
);
