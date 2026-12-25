/** Words with a hyphen, such as "E-Learning" or "Chic-Chac", stay on one line. */
export function Name({ children }: { children: string }) {
  return children.split(/(\S+-\S+)/).map((part, index) =>
    index % 2 === 1 ? (
      <span key={`${index}-${part}`} className="unbroken">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** Long names get smaller type, whatever the CMS contains. */
export const isLongName = (name: string) => name.length > 26 || undefined;
