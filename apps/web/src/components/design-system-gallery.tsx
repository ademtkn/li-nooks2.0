"use client";
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  Input,
  Mascot,
  Modal,
  Progress,
  Select,
  StatCard,
  Tabs,
  ThemeToggle,
} from "@linooks/ui/components";
import { useState } from "react";

/** Internal, no-index reference for keyboard and theme review; never shown in child navigation. */
export function DesignSystemGallery() {
  const [open, setOpen] = useState(false);
  return (
    <main id="main" className="v2-gallery">
      <header>
        <div>
          <p className="v2-eyebrow">LI-NOOKS · COMPONENT REFERENCE</p>
          <h1>Design system v2</h1>
        </div>
        <ThemeToggle lightLabel="Light appearance" darkLabel="Dark appearance" />
      </header>
      <section className="v2-gallery-grid" aria-label="Components">
        <Card>
          <h2>Actions & feedback</h2>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setOpen(true)}>Open dialog</Button>
            <Button variant="gold">Start reading</Button>
            <Button variant="outline">Secondary</Button>
            <Button disabled>Unavailable</Button>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Badge tone="success">Ready</Badge>
            <Badge tone="warning">Pending</Badge>
            <Badge tone="danger">Needs attention</Badge>
            <Badge tone="info">Information</Badge>
          </div>
          <Progress label="Reading progress" value={3} max={4} />
        </Card>
        <Card>
          <h2>Form controls</h2>
          <Input label="Story title" placeholder="A new adventure" />
          <Select
            label="Language"
            defaultValue="en"
            options={[
              { value: "en", label: "English" },
              { value: "ru", label: "Русский" },
              { value: "ky", label: "Кыргызча" },
            ]}
          />
          <Input label="Required field" error="Enter a title to continue." aria-required="true" />
        </Card>
        <StatCard label="Books this week" value="12" detail="Synthetic reference data" />
        <Card>
          <h2>Reading tabs</h2>
          <Tabs
            label="Reference collections"
            items={[
              {
                value: "books",
                label: "Books",
                content: <p>Stories for your next reading adventure.</p>,
              },
              { value: "audio", label: "Audio", content: <p>Listen at your own pace.</p> },
              {
                value: "quizzes",
                label: "Quizzes",
                content: <p>Celebrate what you discovered.</p>,
              },
            ]}
          />
        </Card>
        <Card className="v2-gallery-wide">
          <DataTable
            caption="Synthetic reading library"
            columns={[
              {
                key: "title",
                header: "Title",
                cell: (row: { id: number; title: string; language: string }) => row.title,
              },
              {
                key: "language",
                header: "Language",
                cell: (row: { id: number; title: string; language: string }) => row.language,
              },
            ]}
            rows={[
              { id: 1, title: "A little adventure", language: "English" },
              { id: 2, title: "Друзья облачка", language: "Русский" },
            ]}
            rowKey={(row) => row.id}
            emptyLabel="No stories yet"
          />
        </Card>
        <Card>
          <EmptyState
            title="Your story starts here"
            description="Choose a book and make your first discovery."
            mascotPose="books"
            action={<Button variant="gold">Explore</Button>}
          />
        </Card>
        <Card className="flex items-center justify-center">
          <Mascot pose="wave" width={160} />
        </Card>
      </section>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Ready for your next chapter?"
        description="This dialog supports Escape, a contained keyboard focus and focus restoration."
        closeLabel="Close dialog"
        footer={<Button onClick={() => setOpen(false)}>Continue</Button>}
      >
        <p>Your place in the story is safe.</p>
      </Modal>
    </main>
  );
}
