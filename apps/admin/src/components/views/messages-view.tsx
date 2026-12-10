"use client";

import { DataTable } from "@/components/data-table";
import { LaterNote, PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/format";
import { useMockQuery } from "@/lib/use-mock-query";
import { fetchMessages, sendMessageMock } from "@/mocks/api";
import { messages } from "@/mocks/fixtures";
import { SendMessageRequest } from "@linooks/contracts";
import { type FormEvent, useState } from "react";

const kinds = ["all", "teachers", "school", "class", "kid"] as const;

export function MessagesView() {
  const rows = useMockQuery(["admin", "messages"], fetchMessages, messages);
  const [kind, setKind] = useState<(typeof kinds)[number]>("teachers");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = SendMessageRequest.safeParse({ recipient: { kind }, subject, body });
    if (!parsed.success) {
      setNotice(null);
      setError("Konu ve mesaj gerekli. Konu en fazla 200, mesaj en fazla 5000 karakter.");
      return;
    }
    const result = await sendMessageMock(parsed.data);
    setError(null);
    setNotice(`“${result.subject}” demo taslağı hazırlandı. Gerçek alıcıya mesaj gönderilmedi.`);
    setSubject("");
    setBody("");
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Mesajlar" description="Gönderilmiş kayıtlar ve yeni mesaj taslağı." />
      <LaterNote>
        Örnek mesajlar gösterilir. Bu ekranda gerçek kişilere mesaj gönderilmez.
      </LaterNote>
      <DataTable
        rows={rows}
        rowKey={(row) => row.id}
        empty="Mesaj yok."
        columns={[
          { key: "subject", header: "Konu", cell: (row) => row.subject },
          { key: "from", header: "Gönderen", cell: (row) => row.senderName },
          { key: "kind", header: "Tür", cell: (row) => row.senderKind },
          { key: "at", header: "Tarih", cell: (row) => formatDate(row.sentAt) },
        ]}
      />
      <form
        className="max-w-xl space-y-3 rounded-card border border-slate-200 bg-white p-5"
        onSubmit={onSubmit}
      >
        <div className="space-y-1">
          <Label htmlFor="kind">Alıcı</Label>
          <select
            id="kind"
            className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm"
            value={kind}
            onChange={(event) => setKind(event.target.value as (typeof kinds)[number])}
          >
            {kinds.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="subject">Konu</Label>
          <Input
            id="subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="body">Mesaj</Label>
          <textarea
            id="body"
            rows={4}
            className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
        </div>
        {error ? <p className="text-sm text-brand-danger">{error}</p> : null}
        {notice ? <p className="text-sm text-brand-dark">{notice}</p> : null}
        <Button type="submit">Demo taslağı hazırla</Button>
      </form>
    </div>
  );
}
