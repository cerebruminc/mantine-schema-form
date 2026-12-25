import { useMergedRef } from '@mantine/hooks';
import type Form from '@rjsf/core';
import { getDefaultRegistry, type FormProps } from '@rjsf/core';
import MantineForm, { Templates } from '@rjsf/mantine';
import { isCustomWidget, toErrorList, type BaseInputTemplateProps, type FieldProps } from '@rjsf/utils';
import { useId, useRef, useState } from 'react';
import { widgets } from './widgets';

const { ArrayField } = getDefaultRegistry().fields;

const BaseInput = Templates.BaseInputTemplate!;

// RJSF hides the label when ui:field names a custom field. If the host has
// no such field the standard input renders instead and needs its label back.
function BaseInputTemplate(props: BaseInputTemplateProps) {
  const field = props.options.field;
  const fallback = typeof field === 'string' && !(field in props.registry.fields);
  return <BaseInput {...props} hideLabel={fallback ? props.options.label === false : props.hideLabel} />;
}

// RJSF passes only the array's own messages to a widget. Keep the validator's
// tree and paths intact, including when this array lives inside another row.
function AccessibleArrayField(props: FieldProps) {
  const { errorSchema, rawErrors, registry, schema, uiSchema } = props;
  if (!errorSchema || !(isCustomWidget(uiSchema) || registry.schemaUtils.isMultiSelect(schema))) {
    return <ArrayField {...props} />;
  }

  const messages = toErrorList(errorSchema).flatMap(({ property, message }) => {
    const match = property?.match(/^\.(\d+)(.*)$/);
    return match && message ? [`Entry ${Number(match[1]) + 1}${match[2]} — ${message}`] : [];
  });
  return (
    <ArrayField {...props} rawErrors={messages.length ? [...(rawErrors ?? []), ...messages] : rawErrors} />
  );
}

/** A Mantine-themed RJSF form. The host owns the provider and the validator. */
export function MantineSchemaForm({
  ref,
  fields,
  templates,
  widgets: overrides,
  focusOnFirstError = true,
  liveValidate,
  onError,
  onSubmit,
  ...props
}: FormProps) {
  const prefix = useId();
  const form = useRef<Form>(null);
  const mergedRef = useMergedRef(form, ref);
  const [correcting, setCorrecting] = useState(false);

  return (
    <MantineForm
      idPrefix={prefix}
      {...props}
      ref={mergedRef}
      fields={{ ArrayField: AccessibleArrayField, ...fields }}
      templates={{ BaseInputTemplate, ...templates }}
      widgets={{ ...widgets, ...overrides }}
      liveValidate={liveValidate ?? (correcting ? 'onChange' : undefined)}
      focusOnFirstError={typeof focusOnFirstError === 'function' ? focusOnFirstError : false}
      onError={(errors) => {
        // onError runs after the error text and its aria-describedby are mounted.
        // A single control can own several invalid paths, none with an input ID.
        if (focusOnFirstError === true && errors.length) {
          requestAnimationFrame(() => {
            const element: HTMLFormElement | null = form.current?.formElement.current;
            const invalid = element?.querySelector<HTMLElement>(
              '[aria-invalid="true"]:is(input,button,textarea,select,[tabindex]):not(:disabled), [aria-invalid="true"] input:not(:disabled)',
            );
            if (invalid) invalid.focus();
            else form.current?.focusOnError(errors[0]);
          });
        }
        if (liveValidate === undefined && (props.formData === undefined || props.onChange))
          setCorrecting(true);
        onError?.(errors);
      }}
      onSubmit={(event, submitEvent) => {
        setCorrecting(false);
        onSubmit?.(event, submitEvent);
      }}
    />
  );
}
