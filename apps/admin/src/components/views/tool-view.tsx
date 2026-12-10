"use client";

import { DataTable } from "@/components/data-table";
import { LaterNote, PageHeader } from "@/components/page-header";
import { type ToolSlug, toolTitles } from "@/lib/tools";
import { useMockQuery } from "@/lib/use-mock-query";
import {
  fetchAuthors,
  fetchCategories,
  fetchLanguages,
  fetchLevels,
  fetchPublishers,
  fetchTopics,
} from "@/mocks/api";
import { authors, categories, languages, levels, publishers, topics } from "@/mocks/fixtures";

export function ToolView({ tool }: { tool: ToolSlug }) {
  return (
    <div className="space-y-4">
      <PageHeader
        title={toolTitles[tool]}
        description="İçerik araçlarını ve mevcut kayıtları inceleyin."
      />
      <LaterNote>Örnek kayıtlar salt okunur. Ekleme ve düzenleme henüz bağlı değil.</LaterNote>
      {tool === "languages" ? <Languages /> : null}
      {tool === "levels" ? <Levels /> : null}
      {tool === "categories" ? <Categories /> : null}
      {tool === "authors" ? <Authors /> : null}
      {tool === "publishers" ? <Publishers /> : null}
      {tool === "topics" ? <Topics /> : null}
    </div>
  );
}

function Languages() {
  const rows = useMockQuery(["admin", "languages"], fetchLanguages, languages);
  return (
    <DataTable
      rows={rows}
      rowKey={(row) => row.id}
      empty="Dil yok."
      columns={[
        { key: "code", header: "Kod", cell: (row) => row.code },
        { key: "name", header: "Ad", cell: (row) => row.name },
      ]}
    />
  );
}

function Levels() {
  const rows = useMockQuery(["admin", "levels"], fetchLevels, levels);
  return (
    <DataTable
      rows={rows}
      rowKey={(row) => row.id}
      empty="Seviye yok."
      columns={[
        { key: "code", header: "Kod", cell: (row) => row.code },
        { key: "title", header: "Ad", cell: (row) => row.title },
        { key: "age", header: "Yaş", cell: (row) => `${row.minAge}–${row.maxAge}` },
      ]}
    />
  );
}

function Categories() {
  const rows = useMockQuery(["admin", "categories"], fetchCategories, categories);
  return (
    <DataTable
      rows={rows}
      rowKey={(row) => row.id}
      empty="Kategori yok."
      columns={[
        { key: "ky", header: "KY", cell: (row) => row.title.ky },
        { key: "ru", header: "RU", cell: (row) => row.title.ru },
        { key: "en", header: "EN", cell: (row) => row.title.en },
        { key: "order", header: "Sıra", cell: (row) => row.order },
      ]}
    />
  );
}

function Authors() {
  const rows = useMockQuery(["admin", "authors"], fetchAuthors, authors);
  return (
    <DataTable
      rows={rows}
      rowKey={(row) => row.id}
      empty="Yazar yok."
      columns={[{ key: "name", header: "Ad", cell: (row) => row.name }]}
    />
  );
}

function Publishers() {
  const rows = useMockQuery(["admin", "publishers"], fetchPublishers, publishers);
  return (
    <DataTable
      rows={rows}
      rowKey={(row) => row.id}
      empty="Yayınevi yok."
      columns={[
        { key: "name", header: "Ad", cell: (row) => row.name },
        { key: "count", header: "Kitap", cell: (row) => row.bookCount },
      ]}
    />
  );
}

function Topics() {
  const rows = useMockQuery(["admin", "topics"], fetchTopics, topics);
  return (
    <DataTable
      rows={rows}
      rowKey={(row) => row.id}
      empty="Konu yok."
      columns={[
        { key: "title", header: "Konu", cell: (row) => row.title },
        { key: "count", header: "Kitap", cell: (row) => row.bookCount },
      ]}
    />
  );
}
