import '@mantine/core/styles.css';
import './contacts.css';
import { MantineSchemaForm } from '@cerebruminc/mantine-schema-form';
import { Button, MantineProvider } from '@mantine/core';
import type Form from '@rjsf/core';
import validator from '@rjsf/validator-ajv8';
import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const schema = {
  type: 'object',
  properties: {
    recipients: {
      type: 'array',
      title: 'Recipients',
      description: 'Press Enter after each address.',
      items: { type: 'string', format: 'email' },
    },
  },
} as const;

const uiSchema = { recipients: { 'ui:widget': 'TagsInputWidget' } };
const initialFormData = { recipients: ['sam@demo.test'] };

function Contacts() {
  const form = useRef<Form>(null);
  const [output, setOutput] = useState<{ event: string; value: unknown }>({
    event: 'initialFormData',
    value: initialFormData,
  });

  return (
    <>
      <section>
        <h1>
          <svg aria-hidden="true" width="28" height="24" viewBox="0 0 28 24" fill="none">
            <rect x="1.5" y="3" width="25" height="18" rx="4" stroke="currentColor" strokeWidth="2.4" />
            <path d="m3 6 9 7q2 1.5 4 0l9-7" stroke="currentColor" strokeWidth="2.4" />
          </svg>
          Weekly digest
        </h1>
        <MantineSchemaForm
          ref={form}
          schema={schema}
          uiSchema={uiSchema}
          initialFormData={initialFormData}
          validator={validator}
          noHtml5Validate
          showErrorList={false}
          onError={([error]) =>
            setOutput({ event: 'onError', value: { property: error.property, params: error.params } })
          }
          onSubmit={({ formData }) => setOutput({ event: 'onSubmit', value: formData })}
        >
          <button type="submit" hidden>
            Save
          </button>
        </MantineSchemaForm>
        <Button onClick={() => form.current?.submit()} color="#284ae3" radius="md">
          Save recipients
        </Button>
      </section>
      <aside aria-label="Last form event">
        <div className="event" data-event={output.event}>
          {output.event}
        </div>
        <pre>
          {JSON.stringify(output.value, null, 2)
            .split(/("(?:[^"\\]|\\.)*":?)/g)
            .map((part, index) =>
              index % 2 ? (
                <span key={part} className={part.endsWith(':') ? 'key' : 'value'}>
                  {part}
                </span>
              ) : (
                part
              ),
            )}
        </pre>
      </aside>
    </>
  );
}

const app = document.getElementById('app');
if (!app) throw new Error('Missing app element');
createRoot(app).render(
  <MantineProvider>
    <Contacts />
  </MantineProvider>,
);
