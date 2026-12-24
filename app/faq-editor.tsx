"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";

export type ProductFaq = {
  question: string;
  answer: string;
};

type FaqRow = ProductFaq & {
  key: number;
};

const MAX_FAQS = 8;
const MAX_QUESTION_LEN = 180;
const MAX_ANSWER_LEN = 600;

function normalizeFaqs(input: unknown, nextKey: () => number): FaqRow[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter(
      (item): item is { question?: unknown; answer?: unknown } =>
        Boolean(item) && typeof item === "object",
    )
    .map((item) => ({
      key: nextKey(),
      question: typeof item.question === "string" ? item.question : "",
      answer: typeof item.answer === "string" ? item.answer : "",
    }));
}

export function FaqsEditor({ faqs }: { faqs?: unknown }) {
  const keySeq = useRef(0);
  const nextKey = () => ++keySeq.current;
  const [items, setItems] = useState<FaqRow[]>(() =>
    normalizeFaqs(faqs, nextKey),
  );

  const serialized = JSON.stringify(
    items.map(({ question, answer }) => ({ question, answer })),
  );

  const update = (key: number, field: keyof ProductFaq, value: string) => {
    setItems((prev) =>
      prev.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
  };

  const add = () => {
    setItems((prev) =>
      prev.length >= MAX_FAQS
        ? prev
        : [...prev, { key: nextKey(), question: "", answer: "" }],
    );
  };

  const remove = (key: number) => {
    setItems((prev) => prev.filter((row) => row.key !== key));
  };

  const move = (index: number, delta: -1 | 1) => {
    setItems((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  return (
    <fieldset className="placementGroup faqEditor">
      <legend>
        FAQs ({items.length}/{MAX_FAQS})
      </legend>
      <small>
        Add multiple question and answer pairs shown on the product page and in
        search FAQ schema.
      </small>
      <input type="hidden" name="faqs" value={serialized} />

      {!items.length && (
        <p className="faqEmpty">No FAQs added yet.</p>
      )}

      {items.map((item, index) => (
        <div key={item.key} className="faqCard">
          <div className="faqCardHead">
            <b>FAQ {index + 1}</b>
            <div className="faqCardActions">
              <button
                type="button"
                aria-label={`Move FAQ ${index + 1} up`}
                title="Move up"
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                aria-label={`Move FAQ ${index + 1} down`}
                title="Move down"
                disabled={index === items.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowDown size={15} />
              </button>
              <button
                type="button"
                className="danger"
                aria-label={`Remove FAQ ${index + 1}`}
                title="Remove FAQ"
                onClick={() => remove(item.key)}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
          <label className="grid gap-1">
            <span className="faqFieldLabel">
              <span>Question</span>
              <small>
                {item.question.length}/{MAX_QUESTION_LEN}
              </small>
            </span>
            <input
              type="text"
              maxLength={MAX_QUESTION_LEN}
              value={item.question}
              placeholder="e.g. Does this work with Bluetooth?"
              onChange={(e) => update(item.key, "question", e.target.value)}
            />
          </label>
          <label className="grid gap-1">
            <span className="faqFieldLabel">
              <span>Answer</span>
              <small>
                {item.answer.length}/{MAX_ANSWER_LEN}
              </small>
            </span>
            <textarea
              rows={3}
              maxLength={MAX_ANSWER_LEN}
              value={item.answer}
              placeholder="Write a clear, helpful answer for customers."
              onChange={(e) => update(item.key, "answer", e.target.value)}
            />
          </label>
        </div>
      ))}

      <button
        type="button"
        className="secondary faqAddBtn"
        disabled={items.length >= MAX_FAQS}
        onClick={add}
      >
        <Plus size={16} />
        {items.length >= MAX_FAQS
          ? `Maximum ${MAX_FAQS} FAQs reached`
          : "Add question & answer"}
      </button>
    </fieldset>
  );
}
