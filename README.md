<p align="center">
  <img src="./docs/mark.svg" width="94" alt="">
</p>
<h1 align="center">Mantine Schema Form</h1>
<p align="center">
  Build React forms from JSON Schema with Mantine inputs.<br>
  After a failed save, focus moves to the first invalid field, even in a list of tags.
</p>
<p align="center">
  <a href="#try-it">Try it</a> &nbsp;·&nbsp;
  <a href="#install">Install</a> &nbsp;·&nbsp;
  <a href="#widgets">Widgets</a> &nbsp;·&nbsp;
  <a href="#tested-versions">Tested versions</a> &nbsp;·&nbsp;
  <a href="https://www.npmjs.com/package/@cerebruminc/mantine-schema-form">npm</a>
</p>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./docs/invalid.png">
  <img src="./docs/correction.gif" width="960" alt="A failed save returns focus to Recipients. The user replaces lee with lee@demo.test and saves both addresses.">
</picture>

<p align="center">
  <a href="./docs/invalid.png">Error screenshot</a> &nbsp;·&nbsp;
  <a href="./docs/saved.png">Successful save</a> &nbsp;·&nbsp;
  <a href="./example/contacts.tsx">Example source</a>
</p>

The weekly digest form holds both email addresses as tags in one input. The second address, `lee`, is invalid. The form says **Entry 2** and puts the cursor back in Recipients.

Your `onError` handler still receives `.recipients.1`. That path points to the same address because array indexes start at zero.

## Install

[React JSON Schema Form (RJSF)](https://rjsf-team.github.io/react-jsonschema-form/) reads your schema. This package builds on its Mantine theme, `@rjsf/mantine`. It adds focus handling and widgets for tags, masks and date ranges.

Your app supplies a validator to check the form values against the schema. This example uses AJV 8 in a React 19.2 app with Mantine 9.

```sh
npm install @cerebruminc/mantine-schema-form \
  @mantine/core@9.9.2 @mantine/hooks@9.9.2 @mantine/dates@9.9.2 \
  @rjsf/core@6.5.3 @rjsf/mantine@6.5.3 @rjsf/utils@6.5.3 @rjsf/validator-ajv8@6.5.3
```

Already using `@rjsf/mantine`? Keep it installed. If your app has [compatible versions](#tested-versions) of the peer dependencies, install just `@cerebruminc/mantine-schema-form` and change the import.

```diff
-import Form from '@rjsf/mantine';
+import { MantineSchemaForm as Form } from '@cerebruminc/mantine-schema-form';
```

### Render a form

The schema describes the data. The UI schema chooses how to edit it. Here, `TagsInputWidget` lets someone enter several email addresses in a single field.

If your app already has a `MantineProvider`, put the form inside it. One provider is enough.

```tsx
import '@mantine/core/styles.css';
import { MantineProvider } from '@mantine/core';
import { MantineSchemaForm } from '@cerebruminc/mantine-schema-form';
import validator from '@rjsf/validator-ajv8';

export default function App() {
  return (
    <MantineProvider>
      <MantineSchemaForm
        schema={{
          type: 'object',
          properties: {
            recipients: {
              type: 'array',
              title: 'Recipients',
              items: { type: 'string', format: 'email' },
            },
          },
        }}
        uiSchema={{ recipients: { 'ui:widget': 'TagsInputWidget' } }}
        validator={validator}
        showErrorList={false}
        initialFormData={{ recipients: ['sam@demo.test'] }}
        onSubmit={({ formData }) => console.log(formData.recipients)}
      />
    </MantineProvider>
  );
}
```

Your app loads the stylesheets. For the date picker, import `@mantine/dates/styles.css` after the core stylesheet.

## Try it

To run the example locally, use Node 24.

```sh
git clone https://github.com/cerebruminc/mantine-schema-form.git
cd mantine-schema-form
npm ci --ignore-scripts
npm run demo
```

Open the local file URL printed by `npm run demo`. The page runs directly from disk. The dark panel shows the most recent form event.

1. Type `lee` in Recipients and press <kbd>Enter</kbd> to add it.
2. Press <kbd>Tab</kbd>, then <kbd>Enter</kbd> to save. Focus returns to Recipients.
3. Press <kbd>Backspace</kbd> to remove the last address. Type `lee@demo.test` and press <kbd>Enter</kbd>.
4. Save again. The `onSubmit` panel shows both addresses in the order you entered them.

## How validation works

RJSF normally lists all errors above the form. `showErrorList={false}` hides that summary. Each field keeps its own message. The form connects the message to the input so a screen reader can announce it on focus.

Use one tag input for short lists of strings. For items with several properties, give each item its own row. Each row keeps its errors beside the fields that need attention.

By default, the form checks values on submit. After a failed save, it rechecks on every edit so corrected errors disappear immediately. A successful save ends those checks until the next submit.

If validation slows down typing, set `liveValidate="onBlur"`. Users then see feedback when they leave the field. Set `focusOnFirstError={false}` if your app handles focus.

### Control the form from your app

- `initialFormData` supplies starting values. The form tracks edits.
- `formData` makes the form controlled. In `onChange`, save `event.formData` to your state and pass it back as `formData` so the form can recheck corrections.
- For a Save button outside the form, call `form.current?.submit()` on the RJSF ref. The [weekly digest example](./example/contacts.tsx) shows the wiring.
- Each form generates its own ID prefix. If you set `idPrefix` yourself, give each form on the page a different one.

## Widgets

Set `ui:widget` on the field in `uiSchema`. Put widget settings in `ui:options`.

| Widget | Behavior |
| --- | --- |
| `TagsInputWidget` | Enter adds a tag. Backspace in an empty input removes the last tag. Mantine 9 also lets you tab to each tag's remove button. |
| `SelectWidget` | Preserves numbers, booleans and labelled empty strings. A choice with both an empty label and an empty string value is omitted. |
| `CheckboxesWidget` | Gives related checkboxes a shared label and description. |
| `MaskedInputWidget` | Applies an IMask pattern such as `{ mask: '00-00' }`. The submitted string includes the separator. |
| `DebouncedTextWidget` | Delays changes by `debounce` milliseconds. Blur or Enter sends the pending edit immediately. |
| `DateRangePickerWidget` | Sends two `YYYY-MM-DD` strings after both dates are picked. Clearing sends `null`, so allow it in the schema with `type: ['array', 'null']`. |

For a clear button on a select, tag list or date range, set `'ui:options': { clearable: true }`. A single select uses `ui:emptyValue` for the cleared value.

RJSF accepts your own `widgets`, `fields` and `templates`. Your overrides take precedence. A custom widget needs to connect its own label and errors to the input. Replacing `ArrayField` also replaces the logic that collects item errors.

## What your app installs

React and React DOM render the form. Mantine supplies the controls, hooks and date picker. RJSF supplies the schema engine, utilities and Mantine theme. These eight packages are peers, so the form uses the versions in your app.

The only direct runtime dependency is `react-imask`. Registering the masked input by default has a cost even when the form uses no masks. In the example above, IMask and its React adapter account for about 64 kB of minified JavaScript before compression (esbuild 0.28.2).

Your app chooses the validator. The build and browser test tools stay in this repository.

## Tested versions

Keep the packages in each family on the same version. For each combination below, CI installs the packed library in a clean project and runs the Chromium tests with AJV and `ajv-errors`.

| React and React DOM | Mantine core, hooks and dates | RJSF core, utils and mantine |
| --- | --- | --- |
| 19.2.7 | 9.9.2 | 6.5.3 |
| 19.1.1 | 8.3.16 | 6.3.1 |

In a separate Mantine 8 app we tested a custom RJSF validator backed by `@cfworker/json-schema` 4.1.1. CI covers the AJV configuration.

The package includes TypeScript declarations, CommonJS and an ES module build for web bundlers. If your Vitest configuration lists RJSF in `server.deps.inline`, add this package to that list.

[Contributing and releases](./CONTRIBUTING.md) · [MIT license](./LICENSE)
