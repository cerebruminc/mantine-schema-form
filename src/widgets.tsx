import {
  InputBase,
  MultiSelect,
  Pill,
  Select,
  TagsInput,
  type TagsInputProps,
  TextInput,
} from '@mantine/core';
import { Widgets } from '@rjsf/mantine';
import { DatePickerInput } from '@mantine/dates';
import { useDebouncedCallback } from '@mantine/hooks';
import { enumOptionsIndexForValue, enumOptionsValueForIndex, type WidgetProps } from '@rjsf/utils';
import { useEffect, useRef, useState } from 'react';
import { IMaskInput } from 'react-imask';

function inputProps(props: WidgetProps) {
  const { id, label, hideLabel, name, options, rawErrors, hideError } = props;
  return {
    id,
    name: props.htmlName || id,
    label: hideLabel ? undefined : label,
    'aria-label': hideLabel || !label ? label || name : undefined,
    description: options.description ?? props.schema.description,
    error: hideError ? undefined : rawErrors?.join(' '),
    required: props.required,
    disabled: props.disabled || props.readonly,
    autoFocus: props.autofocus,
    placeholder: props.placeholder ?? options.placeholder,
    onFocus: () => props.onFocus(id, props.value),
    onBlur: () => props.onBlur(id, props.value),
  };
}

function clearButton(label: string) {
  return { 'aria-hidden': false, 'aria-label': `Clear ${label}`, tabIndex: 0 };
}

function TagsInputWidget(props: WidgetProps) {
  const input = useRef<HTMLInputElement>(null);
  // Only Mantine 9's function component supports renderPill. The v8
  // forwardRef wrapper forwards that prop to the DOM and uses Backspace.
  const pillProps: Pick<TagsInputProps, 'renderPill'> =
    typeof TagsInput === 'function'
      ? {
          renderPill: ({ value, onRemove, disabled }) => (
            <Pill
              withRemoveButton={!disabled}
              removeButtonProps={{ 'aria-hidden': false, 'aria-label': `Remove ${value}`, tabIndex: 0 }}
              onRemove={() => {
                onRemove?.();
                input.current?.focus();
              }}
            >
              {value}
            </Pill>
          ),
        }
      : {};
  return (
    <TagsInput
      {...inputProps(props)}
      ref={input}
      openOnFocus={false}
      value={Array.isArray(props.value) ? props.value : []}
      onChange={props.onChange}
      clearable={props.options.clearable === true}
      clearButtonProps={clearButton(props.label)}
      comboboxProps={{ withinPortal: false }}
      {...pillProps}
    />
  );
}

// Let Mantine name the group, instead of rendering a detached label.
function CheckboxesWidget(props: WidgetProps) {
  const { label, description, error } = inputProps(props);
  const wrapperProps = { label, description, 'aria-invalid': error ? true : undefined };
  return <Widgets.CheckboxesWidget {...props} hideLabel options={{ ...props.options, wrapperProps }} />;
}

function SelectWidget(props: WidgetProps) {
  const { value, multiple, options, onChange } = props;
  const { enumDisabled, emptyValue } = options;
  const choices = (options.enumOptions ?? []).filter((item) => item.value !== '' || item.label !== '');
  const selected = enumOptionsIndexForValue(value, choices, multiple);
  const shared = {
    ...inputProps(props),
    data: choices.map((item, index) => ({
      value: String(index),
      label: item.label,
      disabled: Array.isArray(enumDisabled) && enumDisabled.includes(item.value),
    })),
    clearable: options.clearable === true,
    clearButtonProps: clearButton(props.label),
    searchable: true,
    comboboxProps: { withinPortal: false },
  };
  if (multiple) {
    return (
      <MultiSelect
        {...shared}
        value={Array.isArray(selected) ? selected : []}
        onChange={(indices) => onChange(enumOptionsValueForIndex(indices, choices))}
      />
    );
  }
  return (
    <Select
      {...shared}
      value={typeof selected === 'string' ? selected : null}
      onChange={(index) => onChange(index === null ? emptyValue : enumOptionsValueForIndex(index, choices))}
    />
  );
}

function MaskedInputWidget(props: WidgetProps) {
  const { mask, emptyValue } = props.options;
  return (
    <InputBase
      {...inputProps(props)}
      component={IMaskInput}
      mask={String(mask ?? '')}
      value={props.value ?? ''}
      onAccept={(value, _mask, event) => {
        if (event) props.onChange(value === '' ? emptyValue : value);
      }}
    />
  );
}

function DebouncedTextWidget(props: WidgetProps) {
  const { value, options, onChange } = props;
  const [text, setText] = useState(value ?? '');
  const commit = useDebouncedCallback(onChange, Number(options.debounce ?? 0));
  useEffect(() => {
    commit.cancel();
    setText(value ?? '');
  }, [value, commit]);

  return (
    <TextInput
      {...inputProps(props)}
      value={text}
      onChange={(event) => {
        const next = event.currentTarget.value;
        setText(next);
        commit(next === '' ? options.emptyValue : next);
      }}
      onBlur={() => {
        commit.flush();
        props.onBlur(props.id, text === '' ? options.emptyValue : text);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) commit.flush();
      }}
    />
  );
}

function DateRangePickerWidget(props: WidgetProps) {
  const start = props.value?.[0] ?? null;
  const end = props.value?.[1] ?? null;
  const [range, setRange] = useState<[string | null, string | null]>([start, end]);
  useEffect(() => setRange([start, end]), [start, end]);

  return (
    <DatePickerInput
      {...inputProps(props)}
      type="range"
      value={range}
      clearable={props.options.clearable === true}
      clearButtonProps={clearButton(props.label)}
      popoverProps={{ withinPortal: false }}
      onChange={(dates) => {
        setRange(dates);
        if (dates[0] && dates[1]) props.onChange(dates);
        else if (!dates[0] && !dates[1]) props.onChange(null);
      }}
    />
  );
}

export const widgets = {
  CheckboxesWidget,
  SelectWidget,
  TagsInputWidget,
  MaskedInputWidget,
  DebouncedTextWidget,
  DateRangePickerWidget,
};
