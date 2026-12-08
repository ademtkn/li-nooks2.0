/** @jsxRuntime automatic */
/** @jsxImportSource react */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import type { ReactElement } from "react";
import {
  Badge,
  Button,
  DataTable,
  Input,
  Modal,
  Progress,
  Select,
  StatCard,
  Tabs,
} from "../components";

// The existing web test environment supplies React DOM; the UI runtime adds no dependency.
const webRequire = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { renderToStaticMarkup: render } = webRequire("react-dom/server") as {
  renderToStaticMarkup: (element: ReactElement) => string;
};

test("input label, hint and error all reference the actual native control", () => {
  const html = render(
    <Input
      label="Book title"
      id="book-title"
      hint="Use the story language."
      error="A title is required."
      aria-describedby="extra-help"
    />,
  );
  assert.match(html, /<label[^>]+for="book-title"/);
  assert.match(html, /<input[^>]+id="book-title"/);
  assert.match(html, /aria-invalid="true"/);
  assert.match(html, /aria-describedby="extra-help book-title-hint book-title-error"/);
  assert.match(html, /id="book-title-error"[^>]+role="alert"/);
});

test("select remains a labelled native select with disabled options", () => {
  const html = render(
    <Select
      id="locale"
      label="Language"
      defaultValue="en"
      options={[
        { value: "en", label: "English" },
        { value: "ru", label: "Русский", disabled: true },
      ]}
    />,
  );
  assert.match(html, /<label[^>]+for="locale"/);
  assert.match(html, /<select[^>]+id="locale"/);
  assert.match(html, /<option value="en" selected="">English/);
  assert.match(html, /<option value="ru" disabled="">Русский/);
});

test("generated form IDs are distinct and their labels point to existing controls", () => {
  const html = render(
    <>
      <Input label="Book title" />
      <Select label="Language" options={[]} />
    </>,
  );
  const ids = [...html.matchAll(/<(?:input|select)[^>]* id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(ids.length, 2);
  assert.equal(new Set(ids).size, 2);
  for (const id of ids) assert.ok(html.includes(`for="${id}"`));
});

test("progress clamps invalid values and keeps a native accessible label", () => {
  const html = render(<Progress id="reading" label="Reading progress" value={150} max={100} />);
  assert.match(html, /<label for="reading">Reading progress<\/label>/);
  assert.match(html, /<progress[^>]+max="100"[^>]+value="100"/);
  assert.match(html, /aria-valuetext="100%"/);
  const invalid = render(<Progress label="Reading progress" value={Number.NaN} max={0} />);
  assert.match(invalid, /max="100"[^>]+value="0"/);
});

test("table exposes a caption, column headers, row headers and an empty state", () => {
  const columns = [
    {
      key: "name",
      header: "Reader",
      cell: (row: { id: number; name: string }) => row.name,
      rowHeader: true,
    },
  ];
  const html = render(
    <DataTable
      caption="Synthetic readers"
      columns={columns}
      rows={[{ id: 1, name: "Sample Reader" }]}
      rowKey={(row) => row.id}
      emptyLabel="No readers"
    />,
  );
  assert.match(html, /<table[^>]*>/);
  assert.match(html, /<caption>Synthetic readers<\/caption>/);
  assert.match(html, /<th scope="col">Reader<\/th>/);
  assert.match(html, /<th scope="row">Sample Reader<\/th>/);
  assert.doesNotMatch(html, /role="grid"/);
  const empty = render(
    <DataTable
      caption="Synthetic readers"
      columns={columns}
      rows={[]}
      rowKey={(row: { id: number }) => row.id}
      emptyLabel="No readers"
    />,
  );
  assert.match(empty, /colSpan="1"[^>]*>No readers<\/td>/i);
});

test("tab panels are linked and a disabled default tab is never active", () => {
  const html = render(
    <Tabs
      label="Collections"
      defaultValue="locked"
      items={[
        { value: "locked", label: "Unavailable", content: "Locked content", disabled: true },
        { value: "stories", label: "Stories", content: "Choose a story" },
      ]}
    />,
  );
  assert.match(html, /role="tablist" aria-label="Collections"/);
  assert.equal((html.match(/aria-selected="true"/g) ?? []).length, 1);
  assert.match(html, /role="tab"[^>]+aria-selected="false"[^>]+disabled=""/);
  assert.match(html, /role="tabpanel"[^>]+aria-labelledby="[^"]+"/);
  assert.match(html, /role="tabpanel"[^>]+hidden=""/);
});

test("dialog has a title, description and an explicitly named close button before hydration", () => {
  const html = render(
    <Modal
      open={false}
      onOpenChange={() => undefined}
      title="Next chapter"
      description="An accessible modal."
      closeLabel="Close dialog"
    >
      <p>Story preview</p>
    </Modal>,
  );
  assert.match(
    html,
    /<dialog[^>]+aria-modal="true"[^>]+aria-labelledby="[^"]+"[^>]+aria-describedby="[^"]+"/,
  );
  assert.match(html, /<button[^>]+aria-label="Close dialog"/);
  assert.doesNotMatch(html, /<dialog[^>]+open=/);
});

test("buttons keep legacy variants, default to button type and disable loading submissions", () => {
  assert.match(render(<Button variant="gold">Read</Button>), /<button[^>]+type="button"/);
  assert.match(
    render(
      <Button type="submit" loading>
        Save
      </Button>,
    ),
    /type="submit"[^>]+disabled=""[^>]+aria-busy="true"/,
  );
  const link = render(
    <Button asChild variant="outline">
      <a href="/kid/home">Library</a>
    </Button>,
  );
  assert.match(link, /<a[^>]+href="\/kid\/home"/);
  assert.doesNotMatch(link, /<button/);
  const disabledLink = render(
    <Button asChild disabled>
      <a href="/kid/home">Library</a>
    </Button>,
  );
  assert.match(disabledLink, /aria-disabled="true"/);
  assert.match(disabledLink, /tabindex="-1"/);
});

test("status text and labelled statistics remain understandable without color", () => {
  const badge = render(<Badge tone="warning">Pending review</Badge>);
  assert.match(badge, /aria-hidden="true">!<\/span>Pending review/);
  const stat = render(<StatCard label="Books read" value={12} detail="Synthetic reference data" />);
  assert.match(stat, /<dt[^>]*>Books read<\/dt>/);
  assert.match(stat, /<dd[^>]*>12<\/dd>/);
  assert.match(stat, /<dt[^>]*>Books read<\/dt>\s*<dd[^>]*>12<\/dd>/);
});
