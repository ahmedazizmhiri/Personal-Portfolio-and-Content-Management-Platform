"use client";

import { type ComponentProps, useState } from "react";

const itemsOf = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/**
 * A list with one item per line. It keeps the text as it is typed: without
 * that, a space or a new line at the end would be cut off straight away.
 */
export function ListTextarea({
  items,
  onItemsChange,
  ...props
}: Omit<ComponentProps<"textarea">, "value" | "onChange"> & {
  items: readonly string[];
  onItemsChange: (items: string[]) => void;
}) {
  const [typed, setTyped] = useState("");
  const saved = items.join("\n");

  return (
    <textarea
      {...props}
      value={itemsOf(typed).join("\n") === saved ? typed : saved}
      onChange={({ target }) => {
        setTyped(target.value);
        onItemsChange(itemsOf(target.value));
      }}
    />
  );
}
